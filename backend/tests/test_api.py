from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_shipments.db"
    app = create_app(db_path=str(db_file), auto_start_sim=False)
    with TestClient(app) as c:
        yield c


def test_health_and_seed_data(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    branches = client.get("/api/branches").json()
    assert len(branches) == 6
    assert any(b["code"] == "SCR" for b in branches)

    shipments = client.get("/api/shipments").json()
    assert len(shipments) >= 7


def test_create_and_update_shipment_with_websocket(client: TestClient):
    with client.websocket_connect("/ws") as ws:
        snapshot = ws.receive_json()
        assert snapshot["type"] == "snapshot"
        assert len(snapshot["data"]["shipments"]) >= 7

        # Create a new shipment via REST and expect real-time WS push
        create_res = client.post(
            "/api/shipments",
            json={
                "origin_branch": "SCR",
                "destination_branch": "NYC",
                "paper_grade": "20lb Copy Paper (Letter)",
                "quantity_reams": 320,
                "priority": "URGENT",
                "carrier_unit": "DM-TRUCK-99",
                "notes": "Test dispatch",
            },
        )
        assert create_res.status_code == 201
        created = create_res.json()["shipment"]
        assert created["tracking_code"].startswith("DM-2026-")

        ws_created = ws.receive_json()
        assert ws_created["type"] == "shipment.created"
        assert ws_created["data"]["shipment"]["id"] == created["id"]

        # Update status via REST and verify WS broadcast + audit event
        patch_res = client.patch(
            f"/api/shipments/{created['id']}/status",
            json={
                "status": "DELAYED",
                "location_branch": "ALB",
                "delay_minutes": 25,
                "message": "Ice storm on I-87",
            },
        )
        assert patch_res.status_code == 200
        detail = patch_res.json()
        assert detail["shipment"]["status"] == "DELAYED"
        assert detail["shipment"]["delay_minutes"] == 25
        assert len(detail["events"]) == 2

        ws_updated = ws.receive_json()
        assert ws_updated["type"] == "shipment.updated"
        assert ws_updated["data"]["shipment"]["status"] == "DELAYED"

        ws_alert = ws.receive_json()
        assert ws_alert["type"] == "alert.raised"
        assert ws_alert["data"]["shipment"]["id"] == created["id"]


def test_telemetry_webhook_and_simulator_tick(client: TestClient):
    shipments = client.get("/api/shipments").json()
    target = shipments[0]

    tel_res = client.post(
        "/api/telemetry",
        json={
            "tracking_code": target["tracking_code"],
            "status": "IN_TRANSIT",
            "location_branch": "ALB",
            "progress_pct": 62,
            "message": "GPS ping near Albany",
            "sensor_data": {"temp_c": 19.5},
        },
    )
    assert tel_res.status_code == 200
    assert tel_res.json()["shipment"]["progress_pct"] == 62

    tick_res = client.post("/api/simulator/tick")
    assert tick_res.status_code == 200
    assert tick_res.json()["simulator"]["ticks"] == 1


def test_branch_status_toggle(client: TestClient):
    res = client.patch("/api/branches/SCR", json={"status": "DEGRADED"})
    assert res.status_code == 200
    assert res.json()["status"] == "DEGRADED"

    overview = client.get("/api/overview").json()
    assert overview["online_branches"] == 5
