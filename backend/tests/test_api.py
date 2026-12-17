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

<<<<<<< HEAD
=======
        ws_inv_created = ws.receive_json()
        assert ws_inv_created["type"] == "inventory.updated"
        assert "inventory" in ws_inv_created["data"]
        assert "recommendations" in ws_inv_created["data"]

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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

<<<<<<< HEAD
=======
        ws_inv_updated = ws.receive_json()
        assert ws_inv_updated["type"] == "inventory.updated"

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
=======


def test_inventory_forecasts_and_recommendations(client: TestClient):
    inv_res = client.get("/api/inventory")
    assert inv_res.status_code == 200
    forecasts = inv_res.json()
    assert len(forecasts) == 36

    required_fields = {
        "id",
        "branch_code",
        "branch_city",
        "paper_grade",
        "on_hand_reams",
        "incoming_reams",
        "delayed_incoming_reams",
        "daily_burn_rate",
        "safety_stock",
        "reorder_point",
        "days_to_stockout",
        "projected_stockout_iso",
        "severity",
        "updated_at",
    }
    assert required_fields.issubset(forecasts[0].keys())

    severities = {f["severity"] for f in forecasts}
    assert "CRITICAL" in severities
    assert "WARNING" in severities
    assert "HEALTHY" in severities

    nsh_glossy = next(
        f for f in forecasts if f["branch_code"] == "NSH" and f["paper_grade"] == "Glossy Brochure Stock"
    )
    assert nsh_glossy["incoming_reams"] == 300
    assert nsh_glossy["delayed_incoming_reams"] == 300
    assert nsh_glossy["severity"] in ("CRITICAL", "WARNING")

    rec_res = client.get("/api/inventory/recommendations")
    assert rec_res.status_code == 200
    recs = rec_res.json()
    assert len(recs) >= 2
    for rec in recs:
        assert rec["severity"] in ("CRITICAL", "WARNING")
        assert rec["recommended_origin"] != rec["branch_code"]
        assert rec["recommended_origin"] in ("SCR", "ALB", "NYC")
        assert 0 <= rec["confidence_pct"] <= 100
        assert rec["priority"] in ("URGENT", "EXPRESS", "STANDARD")

    # Taking SCR offline should switch recommended_origin to ALB or NYC and broadcast inventory.updated
    with client.websocket_connect("/ws") as ws:
        snap = ws.receive_json()
        assert snap["type"] == "snapshot"
        assert len(snap["data"]["inventory"]) == 36
        assert len(snap["data"]["recommendations"]) >= 2

        patch_res = client.patch("/api/branches/SCR", json={"status": "OFFLINE"})
        assert patch_res.status_code == 200
        msg1 = ws.receive_json()
        msg2 = ws.receive_json()
        assert {msg1["type"], msg2["type"]} == {"branch.updated", "inventory.updated"}

    recs_after = client.get("/api/inventory/recommendations").json()
    for rec in recs_after:
        if rec["branch_code"] != "SCR":
            assert rec["recommended_origin"] in ("ALB", "NYC")


def test_restock_creates_live_shipment_and_ws_events(client: TestClient):
    with client.websocket_connect("/ws") as ws:
        snap = ws.receive_json()
        assert snap["type"] == "snapshot"

        res = client.post(
            "/api/inventory/restock",
            json={
                "branch_code": "STM",
                "paper_grade": "20lb Copy Paper (Letter)",
            },
        )
        assert res.status_code == 201
        detail = res.json()
        shipment = detail["shipment"]
        assert shipment["destination_branch"] == "STM"
        assert shipment["origin_branch"] in ("SCR", "ALB", "NYC")
        assert shipment["origin_branch"] != "STM"
        assert shipment["paper_grade"] == "20lb Copy Paper (Letter)"
        assert shipment["status"] == "ORDERED"
        assert shipment["quantity_reams"] >= 150

        ws_msg1 = ws.receive_json()
        ws_msg2 = ws.receive_json()
        assert ws_msg1["type"] == "shipment.created"
        assert ws_msg1["data"]["shipment"]["id"] == shipment["id"]
        assert ws_msg2["type"] == "inventory.updated"

        updated_stm = next(
            f
            for f in ws_msg2["data"]["inventory"]
            if f["branch_code"] == "STM" and f["paper_grade"] == "20lb Copy Paper (Letter)"
        )
        assert updated_stm["incoming_reams"] >= shipment["quantity_reams"]


def test_simulate_demand_triggers_shortage_and_ws_event(client: TestClient):
    before = next(
        f
        for f in client.get("/api/inventory").json()
        if f["branch_code"] == "ALB" and f["paper_grade"] == "20lb Copy Paper (Letter)"
    )

    with client.websocket_connect("/ws") as ws:
        ws.receive_json()  # snapshot

        sim_res = client.post(
            "/api/inventory/simulate-demand",
            json={
                "branch_code": "ALB",
                "paper_grade": "20lb Copy Paper (Letter)",
                "reams_consumed": 500,
            },
        )
        assert sim_res.status_code == 200
        payload = sim_res.json()
        assert payload["updated"]["on_hand_reams"] == max(0, before["on_hand_reams"] - 500)
        assert isinstance(payload["recommendations"], list)

        ws_inv = ws.receive_json()
        assert ws_inv["type"] == "inventory.updated"

        # Also support no-body demand spike call
        spike_res = client.post("/api/inventory/simulate-demand")
        assert spike_res.status_code == 200
        spike_payload = spike_res.json()
        assert spike_payload["updated"]["severity"] in ("CRITICAL", "WARNING")
        assert ws.receive_json()["type"] == "inventory.updated"


def test_delivered_shipment_increments_inventory(client: TestClient):
    before_item = next(
        f
        for f in client.get("/api/inventory").json()
        if f["branch_code"] == "UTC" and f["paper_grade"] == "Recycled Bond 24lb"
    )
    shipments = client.get("/api/shipments").json()
    utc_ship = next(
        s
        for s in shipments
        if s["destination_branch"] == "UTC"
        and s["paper_grade"] == "Recycled Bond 24lb"
        and s["status"] != "DELIVERED"
    )

    with client.websocket_connect("/ws") as ws:
        ws.receive_json()  # snapshot

        patch_res = client.patch(
            f"/api/shipments/{utc_ship['id']}/status",
            json={"status": "DELIVERED", "location_branch": "UTC", "message": "Signed at Utica dock"},
        )
        assert patch_res.status_code == 200

        ws_ship = ws.receive_json()
        assert ws_ship["type"] == "shipment.updated"
        ws_inv = ws.receive_json()
        assert ws_inv["type"] == "inventory.updated"

        after_item = next(
            f
            for f in ws_inv["data"]["inventory"]
            if f["branch_code"] == "UTC" and f["paper_grade"] == "Recycled Bond 24lb"
        )
        assert after_item["on_hand_reams"] == before_item["on_hand_reams"] + utc_ship["quantity_reams"]
        assert after_item["incoming_reams"] == before_item["incoming_reams"] - utc_ship["quantity_reams"]

    # Idempotent DELIVERED update must not double-credit inventory
    client.patch(f"/api/shipments/{utc_ship['id']}/status", json={"status": "DELIVERED"})
    after_repeat = next(
        f
        for f in client.get("/api/inventory").json()
        if f["branch_code"] == "UTC" and f["paper_grade"] == "Recycled Bond 24lb"
    )
    assert after_repeat["on_hand_reams"] == before_item["on_hand_reams"] + utc_ship["quantity_reams"]
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
