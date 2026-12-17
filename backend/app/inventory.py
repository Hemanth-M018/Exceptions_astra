from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone

from .db import ShipmentRepository
from .models import (
    Branch,
    BranchStatus,
    InventoryForecast,
    InventoryRecord,
    InventorySeverity,
    Priority,
    RestockRecommendation,
    Shipment,
    ShipmentStatus,
)

ACTIVE_INCOMING_STATUSES: frozenset[ShipmentStatus] = frozenset(
    {
        ShipmentStatus.ORDERED,
        ShipmentStatus.PACKED,
        ShipmentStatus.IN_TRANSIT,
        ShipmentStatus.AT_HUB,
        ShipmentStatus.OUT_FOR_DELIVERY,
        ShipmentStatus.DELAYED,
    }
)

STATUS_SUPPLY_WEIGHT: dict[ShipmentStatus, float] = {
    ShipmentStatus.OUT_FOR_DELIVERY: 1.0,
    ShipmentStatus.AT_HUB: 0.9,
    ShipmentStatus.IN_TRANSIT: 0.8,
    ShipmentStatus.PACKED: 0.7,
    ShipmentStatus.ORDERED: 0.65,
    ShipmentStatus.DELAYED: 0.25,
}

PREFERRED_ORIGINS: tuple[str, ...] = ("SCR", "ALB", "NYC")

SEVERITY_RANK: dict[InventorySeverity, int] = {
    InventorySeverity.CRITICAL: 0,
    InventorySeverity.WARNING: 1,
    InventorySeverity.HEALTHY: 2,
}


def _slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


class InventoryPredictor:
    """Predicts branch paper stockouts and computes prioritized restock recommendations."""

    def __init__(self, repo: ShipmentRepository) -> None:
        self.repo = repo

    @staticmethod
    def pick_recommended_origin(
        dest_branch: str,
        branches_by_code: dict[str, Branch],
    ) -> str:
        """Select an ONLINE warehouse/hub origin (preferring SCR, ALB, NYC) distinct from dest_branch."""
        dest = dest_branch.upper()
        for code in PREFERRED_ORIGINS:
            branch = branches_by_code.get(code)
            if branch and branch.code != dest and branch.status == BranchStatus.ONLINE:
                return branch.code

        for branch in branches_by_code.values():
            if branch.code != dest and branch.status == BranchStatus.ONLINE:
                return branch.code

        for code in PREFERRED_ORIGINS:
            if code != dest and code in branches_by_code:
                return code

        for code in branches_by_code:
            if code != dest:
                return code
        return dest

    @staticmethod
    def _effective_shipment_supply(
        shipment: Shipment,
        branches_by_code: dict[str, Branch],
    ) -> float:
        weight = STATUS_SUPPLY_WEIGHT.get(shipment.status, 0.5)
        origin = branches_by_code.get(shipment.origin_branch)
        current = branches_by_code.get(shipment.current_branch)
        if (origin and origin.status == BranchStatus.OFFLINE) or (
            current and current.status == BranchStatus.OFFLINE
        ):
            weight *= 0.25
        elif (origin and origin.status == BranchStatus.DEGRADED) or (
            current and current.status == BranchStatus.DEGRADED
        ):
            weight *= 0.70
        return shipment.quantity_reams * weight

    def _build_forecast_entry(
        self,
        record: InventoryRecord,
        branches_by_code: dict[str, Branch],
        incoming_shipments: list[Shipment],
        now: datetime,
    ) -> tuple[InventoryForecast, float]:
        branch = branches_by_code.get(record.branch_code)
        branch_city = branch.city if branch else record.branch_code
        branch_status = branch.status if branch else BranchStatus.ONLINE

        incoming_reams = sum(s.quantity_reams for s in incoming_shipments)
        delayed_incoming_reams = sum(
            s.quantity_reams for s in incoming_shipments if s.status == ShipmentStatus.DELAYED
        )
        effective_incoming = sum(
            self._effective_shipment_supply(s, branches_by_code) for s in incoming_shipments
        )

        effective_burn = max(1.0, float(record.daily_burn_rate))
        if branch_status == BranchStatus.OFFLINE:
            effective_incoming *= 0.20
            effective_burn *= 1.25
        elif branch_status == BranchStatus.DEGRADED:
            effective_incoming *= 0.75
            effective_burn *= 1.15

        has_imminent_delivery = any(
            s.status == ShipmentStatus.OUT_FOR_DELIVERY for s in incoming_shipments
        )
        if record.on_hand_reams == 0 and not has_imminent_delivery:
            days_to_stockout = 0.0
        else:
            days_to_stockout = round(
                max(0.0, (record.on_hand_reams + effective_incoming) / effective_burn),
                1,
            )

        projected_iso = (now + timedelta(days=days_to_stockout)).isoformat()

        is_critical = (
            days_to_stockout <= 2.5
            or (
                record.on_hand_reams <= record.safety_stock * 0.5
                and effective_incoming < record.safety_stock
            )
            or (branch_status == BranchStatus.OFFLINE and days_to_stockout <= 5.0)
        )
        is_warning = (
            days_to_stockout <= 5.5
            or (
                record.on_hand_reams <= record.reorder_point
                and (record.on_hand_reams + effective_incoming) <= record.reorder_point * 1.15
            )
            or (delayed_incoming_reams > 0 and days_to_stockout <= 7.0)
            or (branch_status == BranchStatus.DEGRADED and days_to_stockout <= 6.5)
        )

        if is_critical:
            severity = InventorySeverity.CRITICAL
        elif is_warning:
            severity = InventorySeverity.WARNING
        else:
            severity = InventorySeverity.HEALTHY

        forecast = InventoryForecast(
            id=record.id,
            branch_code=record.branch_code,
            branch_city=branch_city,
            paper_grade=record.paper_grade,
            on_hand_reams=record.on_hand_reams,
            incoming_reams=incoming_reams,
            delayed_incoming_reams=delayed_incoming_reams,
            daily_burn_rate=record.daily_burn_rate,
            safety_stock=record.safety_stock,
            reorder_point=record.reorder_point,
            days_to_stockout=days_to_stockout,
            projected_stockout_iso=projected_iso,
            severity=severity,
            updated_at=record.updated_at,
        )
        return forecast, effective_incoming

    def _compute_all(
        self,
    ) -> tuple[list[InventoryForecast], dict[str, float], dict[str, Branch]]:
        records = self.repo.list_inventory()
        branches_by_code = {b.code: b for b in self.repo.list_branches()}
        shipments = self.repo.list_shipments()

        incoming_map: dict[tuple[str, str], list[Shipment]] = {}
        for s in shipments:
            if s.status in ACTIVE_INCOMING_STATUSES:
                incoming_map.setdefault((s.destination_branch, s.paper_grade), []).append(s)

        now = datetime.now(timezone.utc)
        forecasts: list[InventoryForecast] = []
        effective_by_id: dict[str, float] = {}

        for rec in records:
            incoming = incoming_map.get((rec.branch_code, rec.paper_grade), [])
            forecast, eff_in = self._build_forecast_entry(rec, branches_by_code, incoming, now)
            forecasts.append(forecast)
            effective_by_id[forecast.id] = eff_in

        forecasts.sort(
            key=lambda f: (
                SEVERITY_RANK[f.severity],
                f.days_to_stockout,
                f.branch_code,
                f.paper_grade,
            )
        )
        return forecasts, effective_by_id, branches_by_code

    def compute_forecasts(self) -> list[InventoryForecast]:
        forecasts, _, _ = self._compute_all()
        return forecasts

    def get_forecast(self, branch_code: str, paper_grade: str) -> InventoryForecast | None:
        code = branch_code.upper()
        for f in self.compute_forecasts():
            if f.branch_code == code and f.paper_grade == paper_grade:
                return f
        return None

    def compute_recommendations(self) -> list[RestockRecommendation]:
        forecasts, effective_by_id, branches_by_code = self._compute_all()
        recommendations: list[RestockRecommendation] = []

        for f in forecasts:
            if f.severity == InventorySeverity.HEALTHY:
                continue

            eff_in = effective_by_id.get(f.id, 0.0)
            origin = self.pick_recommended_origin(f.branch_code, branches_by_code)

            target_stock = max(f.reorder_point * 2, int(round(f.daily_burn_rate * 12)))
            deficit = target_stock - f.on_hand_reams - int(eff_in)
            recommended_reams = max(150, min(2500, ((max(150, deficit) + 49) // 50) * 50))

            if f.severity == InventorySeverity.CRITICAL or f.days_to_stockout <= 2.5:
                priority = Priority.URGENT
            elif f.days_to_stockout <= 4.5 or f.delayed_incoming_reams > 0:
                priority = Priority.EXPRESS
            else:
                priority = Priority.STANDARD

            branch = branches_by_code.get(f.branch_code)
            if f.delayed_incoming_reams > 0:
                reason = (
                    f"{f.delayed_incoming_reams} incoming reams delayed; "
                    f"{f.days_to_stockout:.1f}d effective runway at {f.daily_burn_rate:.0f} reams/day"
                )
            elif branch and branch.status != BranchStatus.ONLINE:
                reason = (
                    f"Branch {f.branch_code} is {branch.status.value}; "
                    f"{f.on_hand_reams} reams on hand ({f.days_to_stockout:.1f}d runway)"
                )
            else:
                reason = (
                    f"On-hand ({f.on_hand_reams} reams) below safety threshold ({f.safety_stock}); "
                    f"{f.days_to_stockout:.1f}d until stockout"
                )

            confidence = 94
            if f.delayed_incoming_reams > 0:
                confidence -= 6
            if branch and branch.status != BranchStatus.ONLINE:
                confidence -= 8
            if f.incoming_reams > 0 and f.delayed_incoming_reams == 0:
                confidence -= 3
            confidence = max(65, min(98, confidence))

            recommendations.append(
                RestockRecommendation(
                    id=f"rec-{f.branch_code.lower()}-{_slugify(f.paper_grade)}",
                    branch_code=f.branch_code,
                    paper_grade=f.paper_grade,
                    severity=f.severity,
                    current_on_hand=f.on_hand_reams,
                    incoming_reams=f.incoming_reams,
                    days_to_stockout=f.days_to_stockout,
                    recommended_origin=origin,
                    recommended_reams=recommended_reams,
                    priority=priority,
                    reason=reason,
                    confidence_pct=confidence,
                )
            )

        return recommendations

    def pick_demand_spike_target(self) -> InventoryRecord | None:
        """Select a stocked SKU to simulate a sudden demand surge."""
        forecasts = self.compute_forecasts()
        records_by_key = {
            (r.branch_code, r.paper_grade): r for r in self.repo.list_inventory()
        }
        # Prefer a HEALTHY retail branch SKU with plenty of stock so the spike creates a clear shortage
        for f in forecasts:
            if f.severity == InventorySeverity.HEALTHY and f.branch_code in ("STM", "NSH", "UTC") and f.on_hand_reams >= 200:
                return records_by_key.get((f.branch_code, f.paper_grade))
        for f in forecasts:
            if f.severity == InventorySeverity.HEALTHY and f.on_hand_reams >= 150:
                return records_by_key.get((f.branch_code, f.paper_grade))
        all_records = sorted(records_by_key.values(), key=lambda r: r.on_hand_reams, reverse=True)
        return all_records[0] if all_records else None
