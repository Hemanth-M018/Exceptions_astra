from __future__ import annotations

import asyncio
import logging
import random
from typing import Any

from .db import ShipmentRepository
from .events import EventBus
<<<<<<< HEAD
from .models import BranchStatus, Shipment, ShipmentStatus
from .predictor import InventoryPredictor
=======
from .inventory import InventoryPredictor
from .models import BranchStatus, InventoryForecast, RestockRecommendation, Shipment, ShipmentStatus
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

logger = logging.getLogger(__name__)

NEXT_STATUS: dict[ShipmentStatus, ShipmentStatus] = {
    ShipmentStatus.ORDERED: ShipmentStatus.PACKED,
    ShipmentStatus.PACKED: ShipmentStatus.IN_TRANSIT,
    ShipmentStatus.IN_TRANSIT: ShipmentStatus.AT_HUB,
    ShipmentStatus.AT_HUB: ShipmentStatus.OUT_FOR_DELIVERY,
    ShipmentStatus.OUT_FOR_DELIVERY: ShipmentStatus.DELIVERED,
}

DELAY_REASONS = [
    "Weather slowdown on I-81 corridor",
    "Loading dock congestion at regional hub",
    "Manifest verification hold — weight mismatch",
    "Driver rerouted due to highway closure",
    "Forklift breakdown during pallet transfer",
]


class SupplyChainSimulator:
    """Real-time telemetry simulator that advances paper shipments and injects supply-chain incidents."""

    def __init__(
        self,
        repo: ShipmentRepository,
        bus: EventBus,
        interval_sec: float = 3.5,
        predictor: InventoryPredictor | None = None,
    ) -> None:
        self.repo = repo
        self.bus = bus
        self.interval_sec = interval_sec
<<<<<<< HEAD
        self.predictor = predictor
=======
        self.predictor = predictor or InventoryPredictor(repo)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        self._task: asyncio.Task[None] | None = None
        self._running = False
        self._ticks = 0

    @property
    def is_running(self) -> bool:
        return self._running and self._task is not None and not self._task.done()

    def status_snapshot(self) -> dict[str, Any]:
        return {
            "running": self.is_running,
            "interval_sec": self.interval_sec,
            "ticks": self._ticks,
        }

    async def start(self) -> None:
        if self.is_running:
            return
        self._running = True
        self._task = asyncio.create_task(self._loop(), name="supply-chain-simulator")
        await self.bus.publish("simulator.status", self.status_snapshot())

    async def stop(self) -> None:
        self._running = False
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        self._task = None
        await self.bus.publish("simulator.status", self.status_snapshot())

    async def _loop(self) -> None:
        try:
            while self._running:
                await asyncio.sleep(self.interval_sec)
                if not self._running:
                    break
                await self.tick()
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Simulator loop crashed")
            self._running = False

    def _pick_transit_branch(self, shipment: Shipment, branch_codes: list[str]) -> str:
        if shipment.status in (ShipmentStatus.ORDERED, ShipmentStatus.PACKED):
            return shipment.origin_branch
        if shipment.status == ShipmentStatus.IN_TRANSIT:
            hubs = [c for c in ("ALB", "NYC") if c != shipment.origin_branch and c in branch_codes]
            return hubs[0] if hubs else shipment.destination_branch
        return shipment.destination_branch

    async def tick(self) -> dict[str, Any] | None:
        """Advance one active shipment and broadcast the update."""
        self._ticks += 1
        shipments = self.repo.list_shipments()
        active = [
            s
            for s in shipments
            if s.status not in (ShipmentStatus.DELIVERED, ShipmentStatus.CANCELLED)
        ]
        if not active:
            return None

        shipment = random.choice(active)
        branches = {b.code: b for b in self.repo.list_branches()}
        current_branch = branches.get(shipment.current_branch)
        dest_branch = branches.get(shipment.destination_branch)

        # Check if current or destination branch is degraded/offline
        branch_impaired = (
            (current_branch and current_branch.status != BranchStatus.ONLINE)
            or (dest_branch and dest_branch.status == BranchStatus.OFFLINE)
        )

        if shipment.status == ShipmentStatus.DELAYED:
            if branch_impaired:
                added = random.randint(5, 15)
                result = self.repo.update_shipment_status(
                    shipment.id,
                    ShipmentStatus.DELAYED,
                    location_branch=shipment.current_branch,
                    delay_minutes=shipment.delay_minutes + added,
                    message=f"Continued hold at {shipment.current_branch} (branch degraded/offline)",
                    source="SIMULATOR",
                    metadata={"tick": self._ticks, "branch_impaired": True},
                )
            else:
                result = self.repo.update_shipment_status(
                    shipment.id,
                    ShipmentStatus.IN_TRANSIT,
                    location_branch=shipment.current_branch,
                    progress_pct=min(85, shipment.progress_pct + 15),
                    message=f"Delay cleared at {shipment.current_branch}; back on schedule",
                    source="SIMULATOR",
                    metadata={"tick": self._ticks, "recovered": True},
                )
        elif branch_impaired or (
            shipment.status in (ShipmentStatus.IN_TRANSIT, ShipmentStatus.AT_HUB)
            and random.random() < 0.16
        ):
            reason = (
                f"Branch {shipment.current_branch} is {current_branch.status.value}"
                if branch_impaired and current_branch
                else random.choice(DELAY_REASONS)
            )
            delay_inc = random.randint(12, 35)
            result = self.repo.update_shipment_status(
                shipment.id,
                ShipmentStatus.DELAYED,
                location_branch=shipment.current_branch,
                delay_minutes=shipment.delay_minutes + delay_inc,
                message=reason,
                source="SIMULATOR",
                metadata={"tick": self._ticks, "incident": True},
            )
        else:
            next_status = NEXT_STATUS.get(shipment.status, ShipmentStatus.DELIVERED)
            next_loc = self._pick_transit_branch(shipment, list(branches.keys()))
            pct_map = {
                ShipmentStatus.PACKED: 25,
                ShipmentStatus.IN_TRANSIT: 55,
                ShipmentStatus.AT_HUB: 72,
                ShipmentStatus.OUT_FOR_DELIVERY: 90,
                ShipmentStatus.DELIVERED: 100,
            }
            result = self.repo.update_shipment_status(
                shipment.id,
                next_status,
                location_branch=next_loc,
                progress_pct=pct_map.get(next_status, 100),
                message=f"{shipment.carrier_unit} reported {next_status.value} at {next_loc}",
                source="SIMULATOR",
                metadata={"tick": self._ticks},
            )

        if not result:
            return None

        updated_shipment, event = result
        overview = self.repo.get_overview()
        payload = {
            "shipment": updated_shipment.model_dump(),
            "event": event.model_dump(),
            "overview": overview.model_dump(),
        }
        await self.bus.publish("shipment.updated", payload)
        if updated_shipment.status == ShipmentStatus.DELAYED:
            await self.bus.publish("alert.raised", {"shipment": updated_shipment.model_dump(), "event": event.model_dump()})
<<<<<<< HEAD

        # Every 2nd simulator tick, draw realistic paper consumption from a branch SKU
        if self._ticks % 2 == 0 and self.predictor is not None:
            branch_items = [
                it
                for it in self.repo.list_inventory()
                if it.branch_code != "SCR" and it.on_hand_reams > 18
            ]
            if branch_items:
                chosen = random.choice(branch_items)
                draw = random.randint(10, min(28, max(10, chosen.on_hand_reams // 3)))
                res = self.repo.record_consumption(
                    chosen.branch_code,
                    chosen.paper_grade,
                    draw,
                    source="SIMULATOR",
                    note=f"Simulated customer demand draw (-{draw} reams) at {chosen.branch_code}",
                    metadata={"tick": self._ticks},
                )
                if res:
                    _, inv_event = res
                    snap = self.predictor.get_snapshot()
                    await self.bus.publish(
                        "inventory.updated",
                        {
                            "inventory": snap.model_dump(),
                            "event": inv_event.model_dump(),
                            "reason": "SIMULATOR_CONSUMPTION",
                        },
                        channel="inventory",
                    )

        return payload
=======
        return payload

    async def simulate_demand_spike(
        self,
        branch_code: str | None = None,
        paper_grade: str | None = None,
        reams_consumed: int | None = None,
    ) -> tuple[InventoryForecast, list[RestockRecommendation]] | None:
        """Simulate a sudden demand spike at a branch and broadcast updated inventory forecasts."""
        if branch_code and paper_grade:
            target = self.repo.get_inventory_item(branch_code, paper_grade)
            if not target:
                return None
        elif branch_code:
            code = branch_code.upper()
            candidates = [r for r in self.repo.list_inventory() if r.branch_code == code]
            if not candidates:
                return None
            target = max(candidates, key=lambda r: r.on_hand_reams)
        elif paper_grade:
            candidates = [r for r in self.repo.list_inventory() if r.paper_grade == paper_grade]
            if not candidates:
                return None
            target = max(candidates, key=lambda r: r.on_hand_reams)
        else:
            target = self.predictor.pick_demand_spike_target()
            if not target:
                return None

        if reams_consumed is not None:
            delta = -abs(reams_consumed)
            burn_mult = None
        else:
            consume = max(int(target.on_hand_reams * 0.72), int(target.daily_burn_rate * 4))
            consume = min(consume, max(0, target.on_hand_reams - 20)) if target.on_hand_reams > 30 else target.on_hand_reams
            delta = -consume
            burn_mult = 1.25

        self.repo.adjust_inventory(
            target.branch_code,
            target.paper_grade,
            delta_reams=delta,
            burn_rate_multiplier=burn_mult,
        )
        forecasts = self.predictor.compute_forecasts()
        recommendations = self.predictor.compute_recommendations()
        updated = next(
            (f for f in forecasts if f.branch_code == target.branch_code and f.paper_grade == target.paper_grade),
            None,
        )
        assert updated is not None
        await self.bus.publish(
            "inventory.updated",
            {
                "inventory": [f.model_dump() for f in forecasts],
                "recommendations": [r.model_dump() for r in recommendations],
            },
        )
        return updated, recommendations
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
