from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Any
from fastapi import FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import ShipmentRepository
from .events import EventBus, WebSocketManager
from .models import (
    Branch,
    BranchStatus,
    CreateShipmentRequest,
    OverviewMetrics,
    Priority,
    Shipment,
    ShipmentDetail,
    ShipmentEvent,
    ShipmentStatus,
    TelemetryIngestRequest,
    UpdateBranchRequest,
    UpdateStatusRequest,
)
from .simulator import SupplyChainSimulator


def create_app(db_path: str | None = None, auto_start_sim: bool | None = None) -> FastAPI:
    repo = ShipmentRepository(db_path or settings.db_path)
    ws_manager = WebSocketManager()
    bus = EventBus(ws_manager)
    simulator = SupplyChainSimulator(repo, bus, interval_sec=settings.simulation_interval_sec)
    should_auto_start = settings.auto_start_simulator if auto_start_sim is None else auto_start_sim

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if should_auto_start:
            await simulator.start()
        try:
            yield
        finally:
            await simulator.stop()

    app = FastAPI(
        title="Dunder Mifflin Supply Chain — Real-Time Shipment Tracker",
        version="0.1.0",
        description="Checkpoint 1 MVP for real-time paper shipment tracking across branches.",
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
    app.state.simulator = simulator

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

    @app.websocket("/ws")
    async def websocket_endpoint(websocket: WebSocket) -> None:
        await ws_manager.connect(websocket)
        try:
            await websocket.send_json(
                {
                    "type": "snapshot",
                    "data": {
                        "overview": repo.get_overview().model_dump(),
                        "branches": [b.model_dump() for b in repo.list_branches()],
                        "shipments": [s.model_dump() for s in repo.list_shipments()],
                        "events": [e.model_dump() for e in repo.list_recent_events(25)],
                        "simulator": simulator.status_snapshot(),
                    },
                }
            )
            while True:
                msg = await websocket.receive_text()
                if msg == "ping":
                    await websocket.send_json({"type": "pong"})
        except WebSocketDisconnect:
            await ws_manager.disconnect(websocket)
        except Exception:
            await ws_manager.disconnect(websocket)

    return app


app = create_app()
