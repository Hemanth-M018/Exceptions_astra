# Dunder Mifflin // Real-Time Shipment Tracker (Path 04 — Checkpoint 1)

> **EXCEPTIONS 2026 · The Office Edition · Branch Wars: Code Edition**
> Built for **Path 04: The Shipment Tracker — The Dunder Mifflin Supply Chain Disaster**.

## Architecture (Built to Grow Across Checkpoints 1–4)

```text
exceptions/
├── backend/
│   ├── app/
│   │   ├── config.py      # 12-factor env configuration (Cloud-ready)
│   │   ├── models.py      # Pydantic domain schemas (Branches, Shipments, Events)
│   │   ├── db.py          # SQLite (WAL) repository + immutable audit event log
│   │   ├── events.py      # WebSocketManager + EventBus pub/sub (Agentic AI & Analytics hook)
│   │   ├── simulator.py   # Live telemetry & incident simulator
│   │   └── main.py        # FastAPI REST + WebSocket (/ws) + Webhook (/api/telemetry)
│   └── tests/
│       └── test_api.py    # End-to-end API & WebSocket tests
├── frontend/
│   └── src/
│       ├── components/    # Hero, Leaflet+OSRM Network Map, Telemetry, Create Modal, Detail Drawer
│       ├── api.ts         # Typed REST client
│       └── App.tsx        # Real-Time Control Tower Dashboard (ReactLenis + GSAP + WS)
└── start-dev.ps1          # One-command local launcher (Backend + Frontend)
```

### How It Maps to Path 04 Domains
- **Real-time Shipments**: Create paper shipments, track progress across 6 Northeast Dunder Mifflin branches (`SCR`, `NYC`, `STM`, `NSH`, `UTC`, `ALB`), inspect immutable audit logs, and watch live status transitions over `/ws`.
- **Interactive Highway Map**: Powered by Leaflet + free CARTO/OSM/Esri map tiles and free OSRM highway routing (`router.project-osrm.org`), showing moving package markers and branch status toggles (`ONLINE` → `DEGRADED` → `OFFLINE`).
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
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
