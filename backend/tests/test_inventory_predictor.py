from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_cp2_shipments.db"
    app = create_app(db_path=str(db_file), auto_start_sim=False)
    with TestClient(app) as c:
        yield c


def test_inventory_snapshot_seed_and_forecast(client: TestClient):
    res = client.get("/api/inventory")
    assert res.status_code == 200
    snap = res.json()

    assert snap["overview"]["total_skus"] == 42
    assert snap["overview"]["critical_count"] >= 2
    assert snap["overview"]["pending_recommendations"] >= 2
    assert len(snap["predictions"]) == 42

    sample = snap["predictions"][0]
    assert len(sample["history_14d"]) == 14
    assert len(sample["forecast_7d"]) == 8  # day 0..7
    assert sample["predicted_daily_demand"] > 0
    assert 0.0 <= sample["shortage_probability"] <= 1.0
    assert len(sample["risk_factors"]) >= 1


def test_cp1_branch_offline_reroutes_cp2_restock_recommendations(client: TestClient):
    recs_before = client.get("/api/inventory/recommendations?status=PENDING").json()
    assert any(r["source_branch"] == "SCR" for r in recs_before)

    # Toggle Scranton Warehouse OFFLINE via CP1 endpoint
    toggle = client.patch("/api/branches/SCR", json={"status": "OFFLINE"})
    assert toggle.status_code == 200

    recs_after = client.get("/api/inventory/recommendations?status=PENDING").json()
    assert len(recs_after) > 0
    # Non-SCR targets must reroute to an ONLINE hub rather than OFFLINE SCR
    for r in recs_after:
        assert r["source_branch"] != "SCR"


def test_cp1_delivery_credits_cp2_inventory_via_event_bus(client: TestClient):
    before = client.get("/api/inventory/predictions?branch=NYC").json()
    target_grade = "20lb Copy Paper (Letter)"
    nyc_copy_before = next(p for p in before if p["paper_grade"] == target_grade)
    initial_on_hand = nyc_copy_before["on_hand_reams"]

    shipments = client.get("/api/shipments").json()
    inbound = next(
        s
        for s in shipments
        if s["destination_branch"] == "NYC"
        and s["paper_grade"] == target_grade
        and s["status"] != "DELIVERED"
    )

    patch_res = client.patch(
        f"/api/shipments/{inbound['id']}/status",
        json={"status": "DELIVERED", "location_branch": "NYC", "message": "Unloaded at NYC dock"},
    )
    assert patch_res.status_code == 200

    after = client.get("/api/inventory/predictions?branch=NYC").json()
    nyc_copy_after = next(p for p in after if p["paper_grade"] == target_grade)
    assert nyc_copy_after["on_hand_reams"] == initial_on_hand + inbound["quantity_reams"]

    events = client.get("/api/inventory/events?limit=10").json()
    assert any(
        e["event_type"] == "INVENTORY_RECEIPT"
        and e["branch_code"] == "NYC"
        and e["delta_reams"] == inbound["quantity_reams"]
        for e in events
    )


def test_demand_spike_and_dispatch_recommendation_end_to_end(client: TestClient):
    with client.websocket_connect("/ws?inventory=1") as ws:
        snapshot = ws.receive_json()
        assert snapshot["type"] == "snapshot"
        assert "inventory" in snapshot["data"]
        assert snapshot["data"]["inventory"]["overview"]["total_skus"] == 42

        # Trigger demand spike on ALB Recycled Bond 24lb
        spike_res = client.post(
            "/api/inventory/simulate-spike",
            json={
                "branch_code": "ALB",
                "paper_grade": "Recycled Bond 24lb",
                "reams_consumed": 200,
            },
        )
        assert spike_res.status_code == 200
        spike_data = spike_res.json()
        assert spike_data["prediction"]["risk_level"] in ("CRITICAL", "HIGH")

        # WebSocket should receive inventory.updated and shortage.alert
        seen_types = set()
        for _ in range(2):
            msg = ws.receive_json()
            seen_types.add(msg["type"])
        assert "inventory.updated" in seen_types

        # Find the generated PENDING recommendation for ALB / Recycled Bond 24lb
        recs = client.get("/api/inventory/recommendations?status=PENDING&branch=ALB").json()
        target_rec = next(r for r in recs if r["paper_grade"] == "Recycled Bond 24lb")
        source_before = next(
            p
            for p in client.get(f"/api/inventory/predictions?branch={target_rec['source_branch']}").json()
            if p["paper_grade"] == "Recycled Bond 24lb"
        )

        # Dispatch recommendation -> creates a live CP1 shipment
        dispatch_res = client.post(f"/api/inventory/recommendations/{target_rec['id']}/dispatch")
        assert dispatch_res.status_code == 200
        dispatched = dispatch_res.json()

        assert dispatched["recommendation"]["status"] == "DISPATCHED"
        tracking = dispatched["recommendation"]["dispatched_tracking_code"]
        assert tracking.startswith("DM-2026-")

        # Verify shipment exists in CP1 API
        ship_res = client.get(f"/api/shipments/{tracking}")
        assert ship_res.status_code == 200
        ship = ship_res.json()["shipment"]
        assert ship["destination_branch"] == "ALB"
        assert ship["paper_grade"] == "Recycled Bond 24lb"
        assert ship["quantity_reams"] == target_rec["recommended_reams"]

        # Verify source warehouse stock was decremented and target inbound increased
        source_after = next(
            p
            for p in client.get(f"/api/inventory/predictions?branch={target_rec['source_branch']}").json()
            if p["paper_grade"] == "Recycled Bond 24lb"
        )
        assert source_after["on_hand_reams"] == max(
            0, source_before["on_hand_reams"] - target_rec["recommended_reams"]
        )

        alb_after = next(
            p
            for p in dispatched["inventory"]["predictions"]
            if p["branch_code"] == "ALB" and p["paper_grade"] == "Recycled Bond 24lb"
        )
        assert alb_after["inbound_reams"] >= target_rec["recommended_reams"]


def test_consume_adjust_and_dismiss(client: TestClient):
    consume = client.post(
        "/api/inventory/consume",
        json={
            "branch_code": "UTC",
            "paper_grade": "20lb Copy Paper (Legal)",
            "reams_consumed": 45,
            "note": "Walk-in law firm order",
        },
    )
    assert consume.status_code == 200
    assert consume.json()["event"]["delta_reams"] <= 0

    adjust = client.patch(
        "/api/inventory/adjust",
        json={
            "branch_code": "UTC",
            "paper_grade": "20lb Copy Paper (Legal)",
            "on_hand_reams": 320,
            "reorder_point_reams": 110,
            "note": "Physical cycle count",
        },
    )
    assert adjust.status_code == 200
    assert adjust.json()["item"]["on_hand_reams"] == 320
    assert adjust.json()["item"]["reorder_point_reams"] == 110

    recs = client.get("/api/inventory/recommendations?status=PENDING").json()
    if recs:
        dismiss = client.post(f"/api/inventory/recommendations/{recs[0]['id']}/dismiss")
        assert dismiss.status_code == 200
        assert dismiss.json()["status"] == "DISMISSED"


def test_simulator_even_tick_emits_consumption_event(client: TestClient):
    res1 = client.post("/api/simulator/tick")
    assert res1.status_code == 200
    res2 = client.post("/api/simulator/tick")
    assert res2.status_code == 200
    assert res2.json()["simulator"]["ticks"] == 2

    events = client.get("/api/inventory/events?limit=20").json()
    assert any(e["source"] == "SIMULATOR" and e["event_type"] == "CONSUMPTION" for e in events)
