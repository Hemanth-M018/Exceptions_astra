from __future__ import annotations

import math
import uuid
from datetime import datetime, timedelta, timezone

import numpy as np

from .db import ShipmentRepository
from .models import (
    Branch,
    BranchStatus,
    ConsumptionPoint,
    ForecastPoint,
    InboundShipmentSummary,
    InventoryItem,
    InventoryOverview,
    InventoryPrediction,
    InventorySnapshot,
    Priority,
    RecommendationStatus,
    RestockRecommendation,
    RiskLevel,
    Shipment,
    ShipmentStatus,
)

ACTIVE_EXCLUDED = {ShipmentStatus.DELIVERED, ShipmentStatus.CANCELLED}


def _normal_cdf(z: float) -> float:
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class InventoryPredictor:
    """Data-science forecasting and restock recommendation engine built over Checkpoint 1 telemetry."""

    def __init__(self, repo: ShipmentRepository) -> None:
        self.repo = repo

    @staticmethod
    def forecast_demand(history: list[ConsumptionPoint]) -> tuple[float, float, float]:
        """Compute EWMA + OLS linear trend daily demand forecast, std dev, and 14d trend %."""
        if not history:
            return 25.0, 4.0, 0.0

        y = np.array([max(0, p.reams_consumed) for p in history], dtype=float)
        n = len(y)
        if n == 1:
            val = max(2.0, float(y[0]))
            return round(val, 1), round(max(2.0, val * 0.15), 1), 0.0

        # Exponentially weighted moving average (recent observations carry stronger weight)
        alpha = 0.25
        weights = np.array([(1.0 - alpha) ** (n - 1 - i) for i in range(n)], dtype=float)
        weights /= weights.sum()
        ewma = float(np.dot(weights, y))

        # OLS linear trend slope over window
        x = np.arange(n, dtype=float)
        slope = float(np.polyfit(x, y, 1)[0])
        mean_y = max(1.0, float(np.mean(y)))

        # Bounded trend adjustment (+1.5 days forward) to avoid runaway extrapolation
        trend_adj = max(-0.25 * ewma, min(0.35 * ewma, slope * 1.5))
        predicted_daily = max(2.0, ewma + trend_adj)
        demand_std = max(2.0, float(np.std(y, ddof=1)))
        trend_pct = (slope * n / mean_y) * 100.0

        return round(predicted_daily, 1), round(demand_std, 1), round(trend_pct, 1)

    @staticmethod
    def _estimate_transit_hours(src: Branch | None, dst: Branch | None, base_hours: float) -> float:
        if not src or not dst:
            return round(base_hours, 1)
        dist_km = _haversine_km(src.lat, src.lng, dst.lat, dst.lng)
        drive_hours = dist_km / 68.0 + 3.5  # Highway speed + dock handling
        if src.status == BranchStatus.DEGRADED:
            drive_hours += 10.0
        elif src.status == BranchStatus.OFFLINE:
            drive_hours += 36.0
        if dst.status == BranchStatus.DEGRADED:
            drive_hours += 6.0
        return round(max(4.0, drive_hours), 1)

    def _evaluate_item(
        self,
        item: InventoryItem,
        branch: Branch,
        scr_branch: Branch | None,
        history: list[ConsumptionPoint],
        inbound_shipments: list[Shipment],
        now_dt: datetime,
    ) -> InventoryPrediction:
        predicted_daily, demand_std, trend_pct = self.forecast_demand(history)
        net_available = max(0, item.on_hand_reams - item.reserved_reams)

        # Evaluate active inbound shipments from CP1
        inbound_summaries: list[InboundShipmentSummary] = []
        inbound_by_day: dict[int, int] = {}
        delay_exposure_hours = 0.0
        total_inbound_reams = 0

        for ship in inbound_shipments:
            total_inbound_reams += ship.quantity_reams
            try:
                eta_dt = datetime.fromisoformat(ship.eta_iso)
                if eta_dt.tzinfo is None:
                    eta_dt = eta_dt.replace(tzinfo=timezone.utc)
            except ValueError:
                eta_dt = now_dt + timedelta(hours=6)

            raw_eta_hours = max(0.5, (eta_dt - now_dt).total_seconds() / 3600.0)
            extra_delay_h = (ship.delay_minutes / 60.0) if ship.status == ShipmentStatus.DELAYED else 0.0
            if ship.status == ShipmentStatus.DELAYED:
                delay_exposure_hours = max(delay_exposure_hours, max(0.5, extra_delay_h))

            effective_eta_h = round(raw_eta_hours + extra_delay_h * 0.5, 1)
            arrival_day = min(7, max(1, int(math.ceil(effective_eta_h / 24.0))))
            inbound_by_day[arrival_day] = inbound_by_day.get(arrival_day, 0) + ship.quantity_reams

            inbound_summaries.append(
                InboundShipmentSummary(
                    id=ship.id,
                    tracking_code=ship.tracking_code,
                    origin_branch=ship.origin_branch,
                    current_branch=ship.current_branch,
                    quantity_reams=ship.quantity_reams,
                    status=ship.status,
                    progress_pct=ship.progress_pct,
                    delay_minutes=ship.delay_minutes,
                    eta_hours=effective_eta_h,
                )
            )

        inbound_summaries.sort(key=lambda s: s.eta_hours)

        # Effective lead time accounts for branch health and primary Scranton warehouse status
        branch_penalty = 0.0
        if branch.status == BranchStatus.DEGRADED:
            branch_penalty = 18.0
        elif branch.status == BranchStatus.OFFLINE:
            branch_penalty = 48.0

        source_penalty = 0.0
        if branch.code != "SCR" and scr_branch is not None:
            if scr_branch.status == BranchStatus.DEGRADED:
                source_penalty = 12.0
            elif scr_branch.status == BranchStatus.OFFLINE:
                source_penalty = 24.0

        effective_lead_hours = round(
            item.lead_time_hours + branch_penalty + source_penalty + delay_exposure_hours, 1
        )
        lead_days = effective_lead_hours / 24.0

        safety_stock = int(round(1.65 * demand_std * math.sqrt(max(0.5, lead_days))))

        # 7-day inventory burn-down & confidence intervals
        forecast_7d: list[ForecastPoint] = []
        running_raw = float(net_available)
        days_until_stockout: float | None = 0.0 if net_available <= 0 else None
        days_until_rop: float | None = 0.0 if net_available <= item.reorder_point_reams else None

        for day in range(0, 8):
            day_date = (now_dt + timedelta(days=day)).date().isoformat()
            if day == 0:
                forecast_7d.append(
                    ForecastPoint(
                        day=0,
                        date=day_date,
                        projected_reams=round(float(net_available), 1),
                        baseline_without_restock=round(float(net_available), 1),
                        lower_bound=round(float(net_available), 1),
                        upper_bound=round(float(net_available), 1),
                        inbound_reams=0,
                    )
                )
                continue

            day_in = inbound_by_day.get(day, 0)
            prev_raw = running_raw
            running_raw = prev_raw - predicted_daily + day_in
            baseline = max(0.0, float(net_available) - day * predicted_daily)
            band = 1.28 * demand_std * math.sqrt(day)

            # Interpolate exact stockout / reorder-breach day fraction
            if days_until_stockout is None and running_raw <= 0:
                denom = max(1.0, prev_raw - running_raw)
                frac = max(0.0, min(1.0, prev_raw / denom))
                days_until_stockout = round((day - 1) + frac, 1)

            if days_until_rop is None and running_raw <= item.reorder_point_reams:
                denom = max(1.0, prev_raw - running_raw)
                frac = max(0.0, min(1.0, (prev_raw - item.reorder_point_reams) / denom))
                days_until_rop = round((day - 1) + frac, 1)

            forecast_7d.append(
                ForecastPoint(
                    day=day,
                    date=day_date,
                    projected_reams=round(max(0.0, running_raw), 1),
                    baseline_without_restock=round(baseline, 1),
                    lower_bound=round(max(0.0, running_raw - band), 1),
                    upper_bound=round(max(0.0, running_raw + band), 1),
                    inbound_reams=day_in,
                )
            )

        if days_until_stockout is None and predicted_daily > 0:
            days_until_stockout = round(7.0 + max(0.0, running_raw) / predicted_daily, 1)

        if days_until_rop is None and predicted_daily > 0:
            excess_over_rop = max(0.0, running_raw - item.reorder_point_reams)
            days_until_rop = round(7.0 + excess_over_rop / predicted_daily, 1)

        # Lead-time shortage probability via Gaussian demand-over-lead-time model
        inbound_within_lead = sum(
            s.quantity_reams for s in inbound_summaries if s.eta_hours <= effective_lead_hours
        )
        expected_lead_demand = predicted_daily * lead_days
        sigma_lead = max(8.0, demand_std * math.sqrt(max(0.4, lead_days)))
        z_score = (expected_lead_demand + safety_stock * 0.45 - (net_available + inbound_within_lead)) / sigma_lead
        prob = _normal_cdf(z_score)

        # Pre-arrival stockout adjustment if stock empties before inbound arrives
        if days_until_stockout is not None and days_until_stockout <= 1.8:
            prob = max(prob, 0.82)
        elif days_until_stockout is not None and days_until_stockout <= 3.0:
            prob = max(prob, 0.56)

        if branch.status != BranchStatus.ONLINE:
            prob = min(0.99, prob + 0.12)
        if any(s.status == ShipmentStatus.DELAYED for s in inbound_summaries):
            prob = min(0.99, prob + 0.10)

        shortage_prob = round(max(0.01, min(0.99, prob)), 2)

        if (days_until_stockout is not None and days_until_stockout <= 2.0) or shortage_prob >= 0.75:
            risk_level = RiskLevel.CRITICAL
        elif (days_until_stockout is not None and days_until_stockout <= 4.0) or shortage_prob >= 0.45:
            risk_level = RiskLevel.HIGH
        elif (
            (days_until_stockout is not None and days_until_stockout <= 7.0)
            or (net_available + total_inbound_reams <= item.reorder_point_reams + safety_stock)
            or shortage_prob >= 0.20
        ):
            risk_level = RiskLevel.MEDIUM
        else:
            risk_level = RiskLevel.LOW

        # Explainable risk drivers
        risk_factors: list[str] = []
        trend_sign = "+" if trend_pct >= 0 else ""
        risk_factors.append(
            f"Burn rate {predicted_daily:.1f} reams/day ({trend_sign}{trend_pct:.1f}% 14d trend)"
        )
        if days_until_stockout is not None and days_until_stockout <= 7.0:
            risk_factors.append(f"Projected stockout in {days_until_stockout:.1f} days")
        if net_available <= item.reorder_point_reams:
            risk_factors.append(
                f"Net stock ({net_available}) below reorder point ({item.reorder_point_reams})"
            )
        if branch.status != BranchStatus.ONLINE:
            risk_factors.append(
                f"Branch {branch.code} is {branch.status.value} (+{int(branch_penalty)}h lead penalty)"
            )
        if source_penalty > 0 and scr_branch is not None:
            risk_factors.append(
                f"Primary warehouse SCR {scr_branch.status.value} (+{int(source_penalty)}h lead penalty)"
            )
        delayed_inbounds = [s for s in inbound_summaries if s.status == ShipmentStatus.DELAYED]
        for s in delayed_inbounds:
            risk_factors.append(
                f"Inbound {s.tracking_code} delayed +{s.delay_minutes}m ({s.quantity_reams} reams)"
            )
        if inbound_summaries and not delayed_inbounds:
            top = inbound_summaries[0]
            risk_factors.append(
                f"Mitigated by {len(inbound_summaries)} inbound shipment(s) (+{total_inbound_reams} reams, next {top.tracking_code} ~{top.eta_hours:.1f}h)"
            )

        return InventoryPrediction(
            branch_code=branch.code,
            branch_name=branch.name,
            branch_role=branch.role,
            branch_status=branch.status,
            paper_grade=item.paper_grade,
            on_hand_reams=item.on_hand_reams,
            reserved_reams=item.reserved_reams,
            net_available_reams=net_available,
            inbound_reams=total_inbound_reams,
            reorder_point_reams=item.reorder_point_reams,
            safety_stock_reams=safety_stock,
            max_capacity_reams=item.max_capacity_reams,
            predicted_daily_demand=predicted_daily,
            demand_std=demand_std,
            demand_trend_pct=trend_pct,
            effective_lead_time_hours=effective_lead_hours,
            days_until_stockout=days_until_stockout,
            days_until_reorder_breach=days_until_rop,
            shortage_probability=shortage_prob,
            risk_level=risk_level,
            risk_factors=risk_factors,
            inbound_shipments=inbound_summaries,
            history_14d=history,
            forecast_7d=forecast_7d,
            updated_at=item.updated_at,
        )

    def _pick_source_branch(
        self,
        target_code: str,
        paper_grade: str,
        branches_by_code: dict[str, Branch],
        inventory_by_key: dict[tuple[str, str], InventoryItem],
    ) -> Branch | None:
        candidates: list[tuple[int, int, Branch]] = []
        for code, br in branches_by_code.items():
            if code == target_code:
                continue
            inv = inventory_by_key.get((code, paper_grade))
            if not inv:
                continue
            surplus = inv.on_hand_reams - inv.reorder_point_reams
            online_tier = 2 if br.status == BranchStatus.ONLINE else (1 if br.status == BranchStatus.DEGRADED else 0)
            if online_tier == 0:
                continue
            role_bonus = 2 if br.role == "WAREHOUSE" else (1 if br.role == "HUB" else 0)
            score = online_tier * 10000 + role_bonus * 1000 + max(-500, surplus)
            candidates.append((score, inv.on_hand_reams, br))

        if not candidates:
            # Emergency fallback if every other branch is OFFLINE
            for code, br in branches_by_code.items():
                if code != target_code:
                    inv = inventory_by_key.get((code, paper_grade))
                    candidates.append((inv.on_hand_reams if inv else 0, 0, br))

        if not candidates:
            return None
        candidates.sort(key=lambda x: (x[0], x[1]), reverse=True)
        return candidates[0][2]

    def _build_recommendations(
        self,
        predictions: list[InventoryPrediction],
        branches_by_code: dict[str, Branch],
        inventory_by_key: dict[tuple[str, str], InventoryItem],
    ) -> list[RestockRecommendation]:
        drafts: list[RestockRecommendation] = []
        now_iso = datetime.now(timezone.utc).isoformat()

        for pred in predictions:
            # Warehouse replenishes only if critically low; branches/hubs replenish on MEDIUM+ risk
            if pred.branch_role == "WAREHOUSE" and pred.risk_level not in (
                RiskLevel.CRITICAL,
                RiskLevel.HIGH,
            ):
                continue

            target_cover_reams = int(round(pred.predicted_daily_demand * 7.0 + pred.safety_stock_reams))
            effective_position = pred.net_available_reams + pred.inbound_reams
            deficit = target_cover_reams - effective_position

            needs_restock = (
                pred.risk_level in (RiskLevel.CRITICAL, RiskLevel.HIGH)
                or (
                    pred.risk_level == RiskLevel.MEDIUM
                    and effective_position < pred.reorder_point_reams + pred.safety_stock_reams
                )
            )
            if not needs_restock or deficit <= 40:
                continue

            src = self._pick_source_branch(
                pred.branch_code, pred.paper_grade, branches_by_code, inventory_by_key
            )
            if not src:
                continue

            headroom = max(50, pred.max_capacity_reams - pred.on_hand_reams)
            rounded_qty = int(math.ceil(max(100, deficit) / 50.0) * 50)
            recommended_reams = min(rounded_qty, min(1500, headroom))
            if recommended_reams < 50:
                recommended_reams = 50

            priority = (
                Priority.URGENT
                if pred.risk_level == RiskLevel.CRITICAL
                else (Priority.EXPRESS if pred.risk_level == RiskLevel.HIGH else Priority.STANDARD)
            )
            dst_branch = branches_by_code.get(pred.branch_code)
            est_arrival = self._estimate_transit_hours(src, dst_branch, pred.effective_lead_time_hours)

            reason_parts = [
                f"{pred.branch_code} has {pred.on_hand_reams} reams on hand",
                f"burning ~{pred.predicted_daily_demand:.1f}/day",
            ]
            if pred.days_until_stockout is not None:
                reason_parts.append(f"stockout in {pred.days_until_stockout:.1f}d")
            if pred.inbound_reams > 0:
                reason_parts.append(f"{pred.inbound_reams} reams already inbound")
            if src.code != "SCR":
                scr_st = branches_by_code.get("SCR")
                if scr_st and scr_st.status != BranchStatus.ONLINE:
                    reason_parts.append(f"rerouted via {src.code} (SCR {scr_st.status.value})")
                else:
                    reason_parts.append(f"sourced from {src.code}")
            else:
                reason_parts.append("replenish from SCR warehouse")

            drafts.append(
                RestockRecommendation(
                    id=str(uuid.uuid4()),
                    target_branch=pred.branch_code,
                    source_branch=src.code,
                    paper_grade=pred.paper_grade,
                    current_reams=pred.on_hand_reams,
                    inbound_reams=pred.inbound_reams,
                    recommended_reams=recommended_reams,
                    safety_stock_reams=pred.safety_stock_reams,
                    priority=priority,
                    reason=" · ".join(reason_parts),
                    risk_level=pred.risk_level,
                    shortage_probability=pred.shortage_probability,
                    days_until_stockout=pred.days_until_stockout,
                    estimated_arrival_hours=est_arrival,
                    status=RecommendationStatus.PENDING,
                    created_at=now_iso,
                    updated_at=now_iso,
                )
            )

        return drafts

    def compute_predictions(self) -> tuple[list[InventoryPrediction], list[RestockRecommendation]]:
        branches = self.repo.list_branches()
        branches_by_code = {b.code: b for b in branches}
        scr_branch = branches_by_code.get("SCR")

        items = self.repo.list_inventory()
        inventory_by_key = {(it.branch_code, it.paper_grade): it for it in items}
        histories = self.repo.get_all_consumption_history(days=14)
        shipments = self.repo.list_shipments()

        inbound_map: dict[tuple[str, str], list[Shipment]] = {}
        for ship in shipments:
            if ship.status in ACTIVE_EXCLUDED:
                continue
            inbound_map.setdefault((ship.destination_branch, ship.paper_grade), []).append(ship)

        now_dt = datetime.now(timezone.utc)
        predictions: list[InventoryPrediction] = []
        for item in items:
            branch = branches_by_code.get(item.branch_code)
            if not branch:
                continue
            key = (item.branch_code, item.paper_grade)
            pred = self._evaluate_item(
                item=item,
                branch=branch,
                scr_branch=scr_branch,
                history=histories.get(key, []),
                inbound_shipments=inbound_map.get(key, []),
                now_dt=now_dt,
            )
            predictions.append(pred)

        risk_rank = {
            RiskLevel.CRITICAL: 0,
            RiskLevel.HIGH: 1,
            RiskLevel.MEDIUM: 2,
            RiskLevel.LOW: 3,
        }
        predictions.sort(
            key=lambda p: (
                risk_rank[p.risk_level],
                -p.shortage_probability,
                p.days_until_stockout if p.days_until_stockout is not None else 999.0,
            )
        )

        drafts = self._build_recommendations(predictions, branches_by_code, inventory_by_key)
        persisted_recs = self.repo.sync_recommendations(drafts)
        return predictions, persisted_recs

    def get_snapshot(self) -> InventorySnapshot:
        predictions, recommendations = self.compute_predictions()
        critical = sum(1 for p in predictions if p.risk_level == RiskLevel.CRITICAL)
        high = sum(1 for p in predictions if p.risk_level == RiskLevel.HIGH)
        medium = sum(1 for p in predictions if p.risk_level == RiskLevel.MEDIUM)
        low = sum(1 for p in predictions if p.risk_level == RiskLevel.LOW)

        pending_recs = [r for r in recommendations if r.status == RecommendationStatus.PENDING]
        dispatched_recs = [r for r in recommendations if r.status == RecommendationStatus.DISPATCHED]
        total_on_hand = sum(p.on_hand_reams for p in predictions)
        dos_values = [p.days_until_stockout for p in predictions if p.days_until_stockout is not None]
        avg_dos = round(sum(dos_values) / len(dos_values), 1) if dos_values else 0.0

        overview = InventoryOverview(
            total_skus=len(predictions),
            critical_count=critical,
            high_count=high,
            medium_count=medium,
            low_count=low,
            pending_recommendations=len(pending_recs),
            dispatched_recommendations=len(dispatched_recs),
            total_recommended_reams=sum(r.recommended_reams for r in pending_recs),
            total_on_hand_reams=total_on_hand,
            avg_days_of_supply=avg_dos,
        )
        return InventorySnapshot(
            overview=overview,
            predictions=predictions,
            recommendations=recommendations,
        )
