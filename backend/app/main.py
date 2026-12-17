from __future__ import annotations

<<<<<<< HEAD
import random
from contextlib import asynccontextmanager
from typing import Any
from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
=======
from contextlib import asynccontextmanager
from typing import Any
from fastapi import Body, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import ShipmentRepository
from .events import EventBus, WebSocketManager
<<<<<<< HEAD
from .models import (
    AdjustInventoryRequest,
    Branch,
    BranchStatus,
    CreateShipmentRequest,
    DispatchRecommendationRequest,
    InventoryEvent,
    InventoryPrediction,
    InventorySnapshot,
    OverviewMetrics,
    Priority,
    RecommendationStatus,
    RecordConsumptionRequest,
    RestockRecommendation,
    RiskLevel,
=======
from .inventory import InventoryPredictor
from .models import (
    Branch,
    BranchStatus,
    CreateShipmentRequest,
    InventoryForecast,
    OverviewMetrics,
    Priority,
    RestockRecommendation,
    RestockRequest,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    Shipment,
    ShipmentDetail,
    ShipmentEvent,
    ShipmentStatus,
<<<<<<< HEAD
    SimulateDemandSpikeRequest,
=======
    SimulateDemandRequest,
    SimulateDemandResponse,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    TelemetryIngestRequest,
    UpdateBranchRequest,
    UpdateStatusRequest,
)
<<<<<<< HEAD
from .predictor import InventoryPredictor
=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
from .simulator import SupplyChainSimulator


def create_app(db_path: str | None = None, auto_start_sim: bool | None = None) -> FastAPI:
    repo = ShipmentRepository(db_path or settings.db_path)
    ws_manager = WebSocketManager()
    bus = EventBus(ws_manager)
    predictor = InventoryPredictor(repo)
    simulator = SupplyChainSimulator(
<<<<<<< HEAD
        repo, bus, interval_sec=settings.simulation_interval_sec, predictor=predictor
    )
    should_auto_start = settings.auto_start_simulator if auto_start_sim is None else auto_start_sim

    async def _on_supply_chain_event(envelope: dict[str, Any]) -> None:
        ev_type = envelope.get("type")
        data = envelope.get("data") or {}

        if ev_type == "shipment.updated":
            ship = data.get("shipment") or {}
            ev = data.get("event") or {}
            new_st = ev.get("new_status")
            prev_st = ev.get("previous_status")
            if new_st == ShipmentStatus.DELIVERED.value and prev_st != ShipmentStatus.DELIVERED.value:
                res = repo.receive_inventory(
                    ship["destination_branch"],
                    ship["paper_grade"],
                    int(ship["quantity_reams"]),
                    source="SHIPMENT_DELIVERY",
                    message=f"Delivered {ship['tracking_code']} (+{ship['quantity_reams']} reams) to {ship['destination_branch']}",
                    metadata={"shipment_id": ship["id"], "tracking_code": ship["tracking_code"]},
                )
                snap = predictor.get_snapshot()
                await bus.publish(
                    "inventory.updated",
                    {
                        "inventory": snap.model_dump(),
                        "event": res[1].model_dump() if res else None,
                        "reason": "SHIPMENT_DELIVERED",
                    },
                    channel="inventory",
                )
            elif new_st != ShipmentStatus.DELAYED.value:
                snap = predictor.get_snapshot()
                await bus.publish(
                    "inventory.updated",
                    {"inventory": snap.model_dump(), "reason": "SHIPMENT_PROGRESS"},
                    channel="inventory",
                )
        elif ev_type in ("shipment.created", "branch.updated", "alert.raised"):
            snap = predictor.get_snapshot()
            await bus.publish(
                "inventory.updated",
                {"inventory": snap.model_dump(), "reason": str(ev_type).upper()},
                channel="inventory",
            )
            if ev_type == "alert.raised":
                critical = [p for p in snap.predictions if p.risk_level == RiskLevel.CRITICAL]
                if critical:
                    await bus.publish(
                        "shortage.alert",
                        {
                            "critical_count": len(critical),
                            "top_risk": critical[0].model_dump(),
                        },
                        channel="inventory",
                    )

    bus.subscribe(_on_supply_chain_event)

=======
        repo,
        bus,
        interval_sec=settings.simulation_interval_sec,
        predictor=predictor,
    )
    should_auto_start = settings.auto_start_simulator if auto_start_sim is None else auto_start_sim

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if should_auto_start:
            await simulator.start()
        try:
            yield
        finally:
            await simulator.stop()

    app = FastAPI(
<<<<<<< HEAD
        title="OmniChain — Shipment Tracker & Inventory Predictor",
        version="0.2.0",
        description="Path 04 Checkpoints 1 & 2: real-time shipment tracking, demand forecasting, and restock recommendations.",
=======
        title="Dunder Mifflin Supply Chain — Real-Time Shipment Tracker",
        version="0.1.0",
        description="Checkpoint 1 MVP for real-time paper shipment tracking across branches.",
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins) + ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.state.repo = repo
    app.state.bus = bus
    app.state.ws_manager = ws_manager
    app.state.predictor = predictor
    app.state.simulator = simulator

<<<<<<< HEAD
=======
    async def _broadcast_inventory_updated() -> None:
        forecasts = predictor.compute_forecasts()
        recommendations = predictor.compute_recommendations()
        await bus.publish(
            "inventory.updated",
            {
                "inventory": [f.model_dump() for f in forecasts],
                "recommendations": [r.model_dump() for r in recommendations],
            },
        )

    async def _on_supply_chain_event(envelope: dict[str, Any]) -> None:
        event_type = envelope.get("type")
        if event_type not in ("shipment.created", "shipment.updated", "branch.updated"):
            return

        if event_type == "shipment.updated":
            data = envelope.get("data") or {}
            shipment_data = data.get("shipment") or {}
            event_data = data.get("event") or {}
            if (
                shipment_data.get("status") == ShipmentStatus.DELIVERED.value
                and event_data.get("previous_status") != ShipmentStatus.DELIVERED.value
            ):
                repo.adjust_inventory(
                    shipment_data["destination_branch"],
                    shipment_data["paper_grade"],
                    int(shipment_data["quantity_reams"]),
                )

        await _broadcast_inventory_updated()

    bus.subscribe(_on_supply_chain_event)

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    async def _broadcast_shipment_change(
        event_name: str, shipment: Shipment, event: ShipmentEvent
    ) -> None:
        overview = repo.get_overview()
        await bus.publish(
            event_name,
            {
                "shipment": shipment.model_dump(),
                "event": event.model_dump(),
                "overview": overview.model_dump(),
            },
        )
        if shipment.status == ShipmentStatus.DELAYED:
            await bus.publish("alert.raised", {"shipment": shipment.model_dump(), "event": event.model_dump()})

    @app.get("/health")
    async def health() -> dict[str, Any]:
        return {
            "status": "ok",
            "ws_clients": ws_manager.client_count,
            "simulator": simulator.status_snapshot(),
        }

    @app.get("/api/overview", response_model=OverviewMetrics)
    async def get_overview() -> OverviewMetrics:
        return repo.get_overview()

    @app.get("/api/branches", response_model=list[Branch])
    async def list_branches() -> list[Branch]:
        return repo.list_branches()

    @app.patch("/api/branches/{code}", response_model=Branch)
    async def update_branch(code: str, body: UpdateBranchRequest) -> Branch:
        updated = repo.update_branch_status(code, body.status)
        if not updated:
            raise HTTPException(status_code=404, detail=f"Branch '{code}' not found")
        overview = repo.get_overview()
        await bus.publish(
            "branch.updated",
            {"branch": updated.model_dump(), "overview": overview.model_dump()},
        )
        return updated

    @app.get("/api/shipments", response_model=list[Shipment])
    async def list_shipments(
        status: ShipmentStatus | None = Query(default=None),
        branch: str | None = Query(default=None),
        priority: Priority | None = Query(default=None),
        q: str | None = Query(default=None),
    ) -> list[Shipment]:
        return repo.list_shipments(status=status, branch=branch, priority=priority, query=q)

    @app.post("/api/shipments", response_model=ShipmentDetail, status_code=201)
    async def create_shipment(body: CreateShipmentRequest) -> ShipmentDetail:
        if body.origin_branch.upper() == body.destination_branch.upper():
            raise HTTPException(status_code=400, detail="Origin and destination branches must differ")
        if not repo.get_branch(body.origin_branch):
            raise HTTPException(status_code=400, detail=f"Unknown origin branch: {body.origin_branch}")
        if not repo.get_branch(body.destination_branch):
            raise HTTPException(status_code=400, detail=f"Unknown destination branch: {body.destination_branch}")

        shipment, event = repo.create_shipment(body)
        await _broadcast_shipment_change("shipment.created", shipment, event)
        return ShipmentDetail(shipment=shipment, events=[event])

    @app.get("/api/shipments/{shipment_id}", response_model=ShipmentDetail)
    async def get_shipment(shipment_id: str) -> ShipmentDetail:
        shipment = repo.get_shipment(shipment_id) or repo.get_shipment_by_tracking(shipment_id)
        if not shipment:
            raise HTTPException(status_code=404, detail="Shipment not found")
        events = repo.get_shipment_events(shipment.id)
        return ShipmentDetail(shipment=shipment, events=events)

    @app.patch("/api/shipments/{shipment_id}/status", response_model=ShipmentDetail)
    async def update_shipment_status(shipment_id: str, body: UpdateStatusRequest) -> ShipmentDetail:
        if body.location_branch and not repo.get_branch(body.location_branch):
            raise HTTPException(status_code=400, detail=f"Unknown branch: {body.location_branch}")

        result = repo.update_shipment_status(
            shipment_id=shipment_id,
            new_status=body.status,
            location_branch=body.location_branch,
            progress_pct=body.progress_pct,
            delay_minutes=body.delay_minutes,
            message=body.message,
            source=body.source,
        )
        if not result:
            raise HTTPException(status_code=404, detail="Shipment not found")

        shipment, event = result
        await _broadcast_shipment_change("shipment.updated", shipment, event)
        events = repo.get_shipment_events(shipment.id)
        return ShipmentDetail(shipment=shipment, events=events)

    @app.post("/api/telemetry", response_model=ShipmentDetail)
    async def ingest_telemetry(body: TelemetryIngestRequest) -> ShipmentDetail:
        shipment = repo.get_shipment_by_tracking(body.tracking_code)
        if not shipment:
            raise HTTPException(status_code=404, detail=f"Tracking code '{body.tracking_code}' not found")
        if body.location_branch and not repo.get_branch(body.location_branch):
            raise HTTPException(status_code=400, detail=f"Unknown branch: {body.location_branch}")

        next_status = body.status or shipment.status
        result = repo.update_shipment_status(
            shipment_id=shipment.id,
            new_status=next_status,
            location_branch=body.location_branch,
            progress_pct=body.progress_pct,
            delay_minutes=body.delay_minutes,
            message=body.message,
            source="TELEMETRY_WEBHOOK",
            metadata=body.sensor_data,
        )
        assert result is not None
        updated, event = result
        await _broadcast_shipment_change("shipment.updated", updated, event)
        return ShipmentDetail(shipment=updated, events=repo.get_shipment_events(updated.id))

    @app.get("/api/events", response_model=list[ShipmentEvent])
    async def list_events(limit: int = Query(default=40, ge=1, le=200)) -> list[ShipmentEvent]:
        return repo.list_recent_events(limit=limit)

    @app.get("/api/simulator/status")
    async def simulator_status() -> dict[str, Any]:
        return simulator.status_snapshot()

    @app.post("/api/simulator/start")
    async def start_simulator() -> dict[str, Any]:
        await simulator.start()
        return simulator.status_snapshot()

    @app.post("/api/simulator/stop")
    async def stop_simulator() -> dict[str, Any]:
        await simulator.stop()
        return simulator.status_snapshot()

    @app.post("/api/simulator/tick")
    async def tick_simulator() -> dict[str, Any]:
        result = await simulator.tick()
        return {"updated": result is not None, "payload": result, "simulator": simulator.status_snapshot()}

<<<<<<< HEAD
    # ── Checkpoint 2: Inventory Predictor & Restock Recommendations ─────────

    @app.get("/api/inventory", response_model=InventorySnapshot)
    async def get_inventory_snapshot() -> InventorySnapshot:
        return predictor.get_snapshot()

    @app.get("/api/inventory/predictions", response_model=list[InventoryPrediction])
    async def list_inventory_predictions(
        branch: str | None = Query(default=None),
        risk_level: RiskLevel | None = Query(default=None),
        paper_grade: str | None = Query(default=None),
        q: str | None = Query(default=None),
    ) -> list[InventoryPrediction]:
        predictions, _ = predictor.compute_predictions()
        filtered = predictions
        if branch:
            b = branch.upper()
            filtered = [p for p in filtered if p.branch_code == b]
        if risk_level:
            filtered = [p for p in filtered if p.risk_level == risk_level]
        if paper_grade:
            filtered = [p for p in filtered if p.paper_grade == paper_grade]
        if q:
            needle = q.strip().lower()
            filtered = [
                p
                for p in filtered
                if needle in p.branch_code.lower()
                or needle in p.branch_name.lower()
                or needle in p.paper_grade.lower()
            ]
        return filtered

    @app.get("/api/inventory/recommendations", response_model=list[RestockRecommendation])
    async def list_restock_recommendations(
        status: RecommendationStatus | None = Query(default=None),
        branch: str | None = Query(default=None),
        priority: Priority | None = Query(default=None),
    ) -> list[RestockRecommendation]:
        predictor.compute_predictions()
        return repo.list_recommendations(status=status, branch=branch, priority=priority)

    @app.post("/api/inventory/recommendations/{rec_id}/dispatch")
    async def dispatch_restock_recommendation(
        rec_id: str,
        body: DispatchRecommendationRequest | None = None,
    ) -> dict[str, Any]:
        req = body or DispatchRecommendationRequest()
        rec = repo.get_recommendation(rec_id)
        if not rec:
            raise HTTPException(status_code=404, detail="Restock recommendation not found")
        if rec.status != RecommendationStatus.PENDING:
            raise HTTPException(
                status_code=400, detail=f"Recommendation already {rec.status.value}"
            )

        source_branch = (req.source_branch or rec.source_branch).upper()
        if source_branch == rec.target_branch:
            raise HTTPException(status_code=400, detail="Source and target branches must differ")
        if not repo.get_branch(source_branch):
            raise HTTPException(status_code=400, detail=f"Unknown source branch: {source_branch}")

        qty = req.quantity_reams or rec.recommended_reams
        priority = req.priority or rec.priority
        carrier = req.carrier_unit or f"DM-RESTOCK-{random.randint(10, 99)}"
        note = req.notes.strip() or (
            f"Auto-restock ({rec.risk_level.value}): {rec.paper_grade} to {rec.target_branch}"
        )

        shipment, event = repo.create_shipment(
            CreateShipmentRequest(
                origin_branch=source_branch,
                destination_branch=rec.target_branch,
                paper_grade=rec.paper_grade,
                quantity_reams=qty,
                priority=priority,
                carrier_unit=carrier,
                notes=note,
            )
        )
        transfer_res = repo.transfer_outbound_inventory(
            source_branch,
            rec.paper_grade,
            qty,
            shipment.tracking_code,
            rec.target_branch,
        )
        updated_rec = repo.mark_recommendation_dispatched(
            rec_id=rec_id,
            shipment_id=shipment.id,
            tracking_code=shipment.tracking_code,
            source_branch=source_branch,
            quantity_reams=qty,
            priority=priority,
        )

        await _broadcast_shipment_change("shipment.created", shipment, event)
        snap = predictor.get_snapshot()
        await bus.publish(
            "inventory.updated",
            {
                "inventory": snap.model_dump(),
                "event": transfer_res[1].model_dump() if transfer_res else None,
                "reason": "RESTOCK_DISPATCHED",
            },
        )
        return {
            "recommendation": updated_rec.model_dump() if updated_rec else None,
            "shipment_detail": ShipmentDetail(shipment=shipment, events=[event]).model_dump(),
            "inventory": snap.model_dump(),
        }

    @app.post("/api/inventory/recommendations/{rec_id}/dismiss", response_model=RestockRecommendation)
    async def dismiss_restock_recommendation(rec_id: str) -> RestockRecommendation:
        updated = repo.mark_recommendation_dismissed(rec_id)
        if not updated:
            raise HTTPException(status_code=404, detail="Restock recommendation not found")
        snap = predictor.get_snapshot()
        await bus.publish(
            "inventory.updated",
            {"inventory": snap.model_dump(), "reason": "RECOMMENDATION_DISMISSED"},
        )
        return updated

    @app.post("/api/inventory/consume")
    async def record_inventory_consumption(body: RecordConsumptionRequest) -> dict[str, Any]:
        if not repo.get_branch(body.branch_code):
            raise HTTPException(status_code=400, detail=f"Unknown branch: {body.branch_code}")
        res = repo.record_consumption(
            body.branch_code,
            body.paper_grade,
            body.reams_consumed,
            source=body.source,
            note=body.note,
        )
        if not res:
            raise HTTPException(
                status_code=404,
                detail=f"No inventory SKU found for {body.branch_code} / {body.paper_grade}",
            )
        item, inv_event = res
        snap = predictor.get_snapshot()
        pred = next(
            (
                p
                for p in snap.predictions
                if p.branch_code == item.branch_code and p.paper_grade == item.paper_grade
            ),
            None,
        )
        await bus.publish(
            "inventory.updated",
            {
                "inventory": snap.model_dump(),
                "event": inv_event.model_dump(),
                "reason": "CONSUMPTION_RECORDED",
            },
        )
        if pred and pred.risk_level in (RiskLevel.CRITICAL, RiskLevel.HIGH):
            await bus.publish(
                "shortage.alert",
                {"critical_count": snap.overview.critical_count, "top_risk": pred.model_dump()},
                channel="inventory",
            )
        return {
            "item": item.model_dump(),
            "event": inv_event.model_dump(),
            "prediction": pred.model_dump() if pred else None,
            "inventory": snap.model_dump(),
        }

    @app.post("/api/inventory/simulate-spike")
    async def simulate_demand_spike(
        body: SimulateDemandSpikeRequest | None = None,
    ) -> dict[str, Any]:
        req = body or SimulateDemandSpikeRequest()
        snap_before = predictor.get_snapshot()

        if req.branch_code and req.paper_grade:
            target_branch = req.branch_code.upper()
            target_grade = req.paper_grade
            item = repo.get_inventory_item(target_branch, target_grade)
            if not item:
                raise HTTPException(
                    status_code=404,
                    detail=f"No inventory SKU found for {target_branch} / {target_grade}",
                )
        else:
            candidates = [
                p
                for p in snap_before.predictions
                if p.branch_role != "WAREHOUSE"
                and p.risk_level in (RiskLevel.LOW, RiskLevel.MEDIUM)
                and p.on_hand_reams >= 80
            ]
            if not candidates:
                candidates = [
                    p
                    for p in snap_before.predictions
                    if p.branch_role != "WAREHOUSE" and p.on_hand_reams > 30
                ]
            if not candidates:
                raise HTTPException(status_code=400, detail="No eligible branch inventory for demand spike")
            chosen_pred = random.choice(candidates)
            target_branch = chosen_pred.branch_code
            target_grade = chosen_pred.paper_grade
            item = repo.get_inventory_item(target_branch, target_grade)
            assert item is not None

        spike_reams = req.reams_consumed or max(65, int(round(item.on_hand_reams * 0.72)))
        res = repo.record_consumption(
            target_branch,
            target_grade,
            spike_reams,
            source="DEMAND_SPIKE",
            note=f"Demand surge at {target_branch}: urgent client bulk order (-{spike_reams} reams of {target_grade})",
            metadata={"spike": True},
        )
        assert res is not None
        updated_item, inv_event = res
        snap = predictor.get_snapshot()
        pred = next(
            (
                p
                for p in snap.predictions
                if p.branch_code == target_branch and p.paper_grade == target_grade
            ),
            None,
        )
        await bus.publish(
            "inventory.updated",
            {
                "inventory": snap.model_dump(),
                "event": inv_event.model_dump(),
                "reason": "DEMAND_SPIKE",
            },
        )
        if pred:
            await bus.publish(
                "shortage.alert",
                {"critical_count": snap.overview.critical_count, "top_risk": pred.model_dump()},
                channel="inventory",
            )
        return {
            "item": updated_item.model_dump(),
            "event": inv_event.model_dump(),
            "prediction": pred.model_dump() if pred else None,
            "inventory": snap.model_dump(),
        }

    @app.patch("/api/inventory/adjust")
    async def adjust_inventory(body: AdjustInventoryRequest) -> dict[str, Any]:
        if not repo.get_branch(body.branch_code):
            raise HTTPException(status_code=400, detail=f"Unknown branch: {body.branch_code}")
        res = repo.adjust_inventory(
            body.branch_code,
            body.paper_grade,
            on_hand_reams=body.on_hand_reams,
            reorder_point_reams=body.reorder_point_reams,
            note=body.note,
        )
        if not res:
            raise HTTPException(
                status_code=404,
                detail=f"No inventory SKU found for {body.branch_code} / {body.paper_grade}",
            )
        item, inv_event = res
        snap = predictor.get_snapshot()
        await bus.publish(
            "inventory.updated",
            {
                "inventory": snap.model_dump(),
                "event": inv_event.model_dump(),
                "reason": "INVENTORY_ADJUSTED",
            },
        )
        return {
            "item": item.model_dump(),
            "event": inv_event.model_dump(),
            "inventory": snap.model_dump(),
        }

    @app.get("/api/inventory/events", response_model=list[InventoryEvent])
    async def list_inventory_events(limit: int = Query(default=40, ge=1, le=200)) -> list[InventoryEvent]:
        return repo.list_inventory_events(limit=limit)

    @app.websocket("/ws")
    async def websocket_endpoint(
        websocket: WebSocket,
        inventory: bool = Query(default=False),
    ) -> None:
        channels = {"shipments", "inventory"} if inventory else {"shipments"}
        await ws_manager.connect(websocket, channels=channels)
        try:
=======
    @app.get("/api/inventory", response_model=list[InventoryForecast])
    async def list_inventory() -> list[InventoryForecast]:
        return predictor.compute_forecasts()

    @app.get("/api/inventory/recommendations", response_model=list[RestockRecommendation])
    async def list_inventory_recommendations() -> list[RestockRecommendation]:
        return predictor.compute_recommendations()

    @app.post("/api/inventory/restock", response_model=ShipmentDetail, status_code=201)
    async def create_restock_shipment(body: RestockRequest) -> ShipmentDetail:
        dest_branch = repo.get_branch(body.branch_code)
        if not dest_branch:
            raise HTTPException(status_code=400, detail=f"Unknown destination branch: {body.branch_code}")

        branches_by_code = {b.code: b for b in repo.list_branches()}
        if body.origin_branch:
            origin_branch = repo.get_branch(body.origin_branch)
            if not origin_branch:
                raise HTTPException(status_code=400, detail=f"Unknown origin branch: {body.origin_branch}")
            origin_code = origin_branch.code
        else:
            origin_code = predictor.pick_recommended_origin(dest_branch.code, branches_by_code)

        if origin_code == dest_branch.code:
            raise HTTPException(status_code=400, detail="Origin and destination branches must differ")

        matching_rec = next(
            (
                r
                for r in predictor.compute_recommendations()
                if r.branch_code == dest_branch.code and r.paper_grade == body.paper_grade
            ),
            None,
        )
        quantity = body.quantity_reams or (matching_rec.recommended_reams if matching_rec else 300)
        priority = body.priority or (matching_rec.priority if matching_rec else Priority.EXPRESS)

        req = CreateShipmentRequest(
            origin_branch=origin_code,
            destination_branch=dest_branch.code,
            paper_grade=body.paper_grade,
            quantity_reams=quantity,
            priority=priority,
            carrier_unit="DM-RESTOCK-01",
            notes=f"Restock dispatch ({priority.value}) for {dest_branch.code} — {body.paper_grade}",
        )
        shipment, event = repo.create_shipment(req)
        await _broadcast_shipment_change("shipment.created", shipment, event)
        return ShipmentDetail(shipment=shipment, events=[event])

    @app.post("/api/inventory/simulate-demand", response_model=SimulateDemandResponse)
    async def simulate_demand(
        body: SimulateDemandRequest | None = Body(default=None),
    ) -> SimulateDemandResponse:
        if body and body.branch_code and not repo.get_branch(body.branch_code):
            raise HTTPException(status_code=400, detail=f"Unknown branch: {body.branch_code}")

        result = await simulator.simulate_demand_spike(
            branch_code=body.branch_code if body else None,
            paper_grade=body.paper_grade if body else None,
            reams_consumed=body.reams_consumed if body else None,
        )
        if not result:
            raise HTTPException(status_code=404, detail="Inventory record not found for demand simulation")
        updated, recommendations = result
        return SimulateDemandResponse(updated=updated, recommendations=recommendations)

    @app.websocket("/ws")
    async def websocket_endpoint(websocket: WebSocket) -> None:
        await ws_manager.connect(websocket)
        try:
            forecasts = predictor.compute_forecasts()
            recommendations = predictor.compute_recommendations()
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
            await websocket.send_json(
                {
                    "type": "snapshot",
                    "data": {
                        "overview": repo.get_overview().model_dump(),
                        "branches": [b.model_dump() for b in repo.list_branches()],
                        "shipments": [s.model_dump() for s in repo.list_shipments()],
                        "events": [e.model_dump() for e in repo.list_recent_events(25)],
                        "simulator": simulator.status_snapshot(),
<<<<<<< HEAD
                        "inventory": predictor.get_snapshot().model_dump(),
                        "inventory_events": [e.model_dump() for e in repo.list_inventory_events(25)],
=======
                        "inventory": [f.model_dump() for f in forecasts],
                        "recommendations": [r.model_dump() for r in recommendations],
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                    },
                }
            )
            while True:
                msg = await websocket.receive_text()
                if msg == "ping":
                    await websocket.send_json({"type": "pong"})
<<<<<<< HEAD
                elif msg == "subscribe:inventory":
                    await ws_manager.enable_channel(websocket, "inventory")
                    await websocket.send_json(
                        {
                            "type": "inventory.updated",
                            "data": {"inventory": predictor.get_snapshot().model_dump(), "reason": "SUBSCRIBED"},
                        }
                    )
=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        except WebSocketDisconnect:
            await ws_manager.disconnect(websocket)
        except Exception:
            await ws_manager.disconnect(websocket)

    return app


app = create_app()
