<<<<<<< HEAD
# OmniChain // Shipment Tracker & Inventory Predictor (Path 04 — Checkpoints 1 & 2)

> **EXCEPTIONS 2026 · The Office Edition · Branch Wars: Code Edition**
> Built for **Path 04: The Dunder Mifflin Supply Chain Disaster** (Checkpoint 1 + Checkpoint 2).

## Architecture (Checkpoints 1 → 2)
=======
# Dunder Mifflin // Real-Time Shipment Tracker & Inventory Predictor (Path 04 — Checkpoints 1 & 2)

> **EXCEPTIONS 2026 · The Office Edition · Branch Wars: Code Edition**
> Built for **Path 04: The Shipment Tracker — The Dunder Mifflin Supply Chain Disaster**.

## Architecture (Built to Grow Across Checkpoints 1–4)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

```text
exceptions/
├── backend/
│   ├── app/
│   │   ├── config.py      # 12-factor env configuration (Cloud-ready)
<<<<<<< HEAD
│   │   ├── models.py      # Pydantic domain schemas (Shipments, Inventory, Forecasts, Restocks)
│   │   ├── db.py          # SQLite (WAL) persistence + shipment & inventory audit logs
│   │   ├── events.py      # WebSocketManager + EventBus pub/sub
│   │   ├── predictor.py   # CP2 EWMA+OLS demand forecasting & restock recommendation engine
│   │   ├── simulator.py   # Live telemetry, incident & consumption simulator
│   │   └── main.py        # FastAPI REST + WebSocket (/ws) + Telemetry + Inventory APIs
│   └── tests/
│       ├── test_api.py                 # CP1 end-to-end API & WebSocket tests
│       └── test_inventory_predictor.py # CP2 forecasting, EventBus & restock dispatch tests
├── frontend/
│   └── src/
│       ├── components/    # Hero, Network Map, Dispatch Board, Inventory Predictor, Forecast Charts
│       ├── api.ts         # Typed REST client (CP1 + CP2)
│       └── App.tsx        # Unified Control Tower & Inventory Predictor Dashboard
└── start-dev.ps1          # One-command local launcher (Backend + Frontend)
```

### How Checkpoint 2 Extends Checkpoint 1
- **CP1 → CP2 (EventBus & Telemetry Loop)**:
  - Registering an `EventBus.subscribe()` listener in `main.py` automatically credits destination branch stock (`on_hand_reams`) whenever a CP1 shipment transitions to `DELIVERED`.
  - Toggling branch health (`ONLINE` → `DEGRADED` → `OFFLINE`) or delaying an inbound shipment in CP1 immediately recalculates effective lead times, shortage probabilities, and reroutes recommended source hubs away from impaired nodes.
- **CP2 → CP1 (Forecasting & 1-Click Restock Dispatch)**:
  - `InventoryPredictor` fits EWMA + OLS linear trend over 14-day branch consumption history across 42 branch × paper-grade SKUs, computes safety stock (`1.65 * σ * √L`) and 7-day burn-down curves with 80% confidence bands, and flags `CRITICAL` / `HIGH` / `MEDIUM` shortages.
  - Approving a restock recommendation (`POST /api/inventory/recommendations/{id}/dispatch`) creates a live CP1 shipment (`DM-2026-xxxx`), deducts warehouse stock, updates the Leaflet highway map, and streams updates over `/ws`.
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

## Quick Start

### Option 1: One Command (Windows PowerShell)
```powershell
.\start-dev.ps1
```

### Option 2: Manual Start
**Backend (port 8000):**
```powershell
<<<<<<< HEAD
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
=======
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
```

**Frontend (port 5173):**
```powershell
cd frontend
<<<<<<< HEAD
npm install
=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
npm run dev
```

Open **http://localhost:5173** in your browser.

## Run Tests
```powershell
<<<<<<< HEAD
cd backend
python -m pytest tests -v
=======
$env:PYTHONPATH="backend"; backend\.venv\Scripts\python.exe -m pytest backend\tests -v
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
```
