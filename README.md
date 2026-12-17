# Dunder Mifflin // Real-Time Shipment Tracker & Inventory Predictor (Path 04 — Checkpoints 1 & 2)

> **EXCEPTIONS 2026 · The Office Edition · Branch Wars: Code Edition**
> Built for **Path 04: The Shipment Tracker — The Dunder Mifflin Supply Chain Disaster**.

## Architecture (Built to Grow Across Checkpoints 1–4)

```text
exceptions/
├── backend/
│   ├── app/
│   │   ├── config.py      # 12-factor env configuration (Cloud-ready)
│   │   ├── models.py      # Pydantic domain schemas (Branches, Shipments, Events, Inventory)
│   │   ├── db.py          # SQLite (WAL) repository + branch_inventory + audit event log
│   │   ├── events.py      # WebSocketManager + EventBus pub/sub (Inventory & Agentic AI hooks)
│   │   ├── inventory.py   # InventoryPredictor: shortage forecasting & restock recommendations
│   │   ├── simulator.py   # Live telemetry, incident & demand-spike simulator
│   │   └── main.py        # FastAPI REST + WebSocket (/ws) + Webhook (/api/telemetry)
│   └── tests/
│       └── test_api.py    # End-to-end API & WebSocket tests (CP1 + CP2)
├── frontend/
│   └── src/
│       ├── components/    # Hero, Leaflet+OSRM Map, InventoryPredictor, Telemetry, Modal, Drawer
│       ├── api.ts         # Typed REST client (Shipments + Inventory & Restock)
│       └── App.tsx        # Real-Time Control Tower Dashboard (ReactLenis + GSAP + WS)
└── start-dev.ps1          # One-command local launcher (Backend + Frontend)
```

### How It Maps to Path 04 Domains
- **Real-time Shipments**: Create paper shipments, track progress across 6 Northeast Dunder Mifflin branches (`SCR`, `NYC`, `STM`, `NSH`, `UTC`, `ALB`), inspect immutable audit logs, and watch live status transitions over `/ws`.
- **Interactive Highway Map**: Powered by Leaflet + free CARTO/OSM/Esri map tiles and free OSRM highway routing (`router.project-osrm.org`), showing moving package markers and branch status toggles (`ONLINE` → `DEGRADED` → `OFFLINE`).
- **Checkpoint 2 — The Inventory Predictor**:
  - **Shortage Forecasting (`InventoryPredictor`)**: Tracks `branch_inventory` across all 6 branches and 6 paper grades, factoring in `on_hand_reams`, `daily_burn_rate`, active incoming shipments (`ORDERED`..`OUT_FOR_DELIVERY`), `DELAYED` shipment supply penalties, and `DEGRADED`/`OFFLINE` branch disruptions to compute `days_to_stockout`, `projected_stockout_iso`, and `CRITICAL` / `WARNING` / `HEALTHY` severity.
  - **Restock Recommendations & Live Dispatch**: Suggests prioritized (`URGENT` / `EXPRESS` / `STANDARD`) restock orders from `ONLINE` hubs (`SCR`, `ALB`, `NYC`) with confidence scores and one-click dispatch onto the live CP1 Control Tower & Map.
  - **Inventory & Demand Endpoints**:
    - `GET /api/inventory` — Branch/SKU stockout forecasts (`InventoryForecast[]`).
    - `GET /api/inventory/recommendations` — Prioritized restock recommendations (`RestockRecommendation[]`).
    - `POST /api/inventory/restock` — Dispatches a real CP1 shipment (`201` `ShipmentDetail`) and broadcasts `shipment.created` + `inventory.updated`.
    - `POST /api/inventory/simulate-demand` — Simulates a demand spike, persists updated inventory/burn rate, and broadcasts `inventory.updated`.
  - **Auto-Replenishment on Delivery**: An `EventBus` subscriber automatically increments the destination branch's `on_hand_reams` when any shipment transitions to `DELIVERED` and pushes `inventory.updated` over `WS /ws` (alongside `inventory` and `recommendations` in the initial `snapshot`).
- **Networks & Webhooks**: `POST /api/telemetry` webhook ingestion for external GPS/IoT trackers.
- **Data Science Ready**: Every state transition is persisted as a structured event in `shipment_events` with timestamps, branch nodes, and delay metrics.
- **Agentic AI Ready**: `EventBus.subscribe()` in `backend/app/events.py` provides an async hook where autonomous rerouting/anomaly agents can react to `alert.raised` and `shipment.updated` events in later checkpoints.
- **Cloud Ready**: Env-driven config, `/health` probe, and cleanly decoupled API + SPA frontend.

## Quick Start

### Option 1: One Command (Windows PowerShell)
```powershell
.\start-dev.ps1
```

### Option 2: Manual Start
**Backend (port 8000):**
```powershell
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

**Frontend (port 5173):**
```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

## Run Tests
```powershell
$env:PYTHONPATH="backend"; backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
