# OmniChain // Shipment Tracker & Inventory Predictor (Path 04 — Checkpoints 1 & 2)

> **EXCEPTIONS 2026 · The Office Edition · Branch Wars: Code Edition**
> Built for **Path 04: The Dunder Mifflin Supply Chain Disaster** (Checkpoint 1 + Checkpoint 2).

## Architecture (Checkpoints 1 → 2)

```text
exceptions/
├── backend/
│   ├── app/
│   │   ├── config.py      # 12-factor env configuration (Cloud-ready)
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

## Quick Start

### Option 1: One Command (Windows PowerShell)
```powershell
.\start-dev.ps1
```

### Option 2: Manual Start
**Backend (port 8000):**
```powershell
python -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

**Frontend (port 5173):**
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Run Tests
```powershell
cd backend
python -m pytest tests -v
```
