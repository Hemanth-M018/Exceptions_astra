from __future__ import annotations

<<<<<<< HEAD
import hashlib
import json
import math
=======
import json
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from typing import Any, Iterator

from .models import (
<<<<<<< HEAD
    PAPER_GRADES,
    Branch,
    BranchStatus,
    ConsumptionPoint,
    CreateShipmentRequest,
    InventoryEvent,
    InventoryItem,
    OverviewMetrics,
    Priority,
    RecommendationStatus,
    RestockRecommendation,
    RiskLevel,
=======
    Branch,
    BranchStatus,
    CreateShipmentRequest,
    InventoryRecord,
    OverviewMetrics,
    Priority,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    Shipment,
    ShipmentEvent,
    ShipmentStatus,
)

STATUS_PROGRESS_DEFAULTS: dict[ShipmentStatus, int] = {
    ShipmentStatus.ORDERED: 10,
    ShipmentStatus.PACKED: 25,
    ShipmentStatus.IN_TRANSIT: 55,
    ShipmentStatus.AT_HUB: 70,
    ShipmentStatus.OUT_FOR_DELIVERY: 90,
    ShipmentStatus.DELAYED: 50,
    ShipmentStatus.DELIVERED: 100,
    ShipmentStatus.CANCELLED: 0,
}

SEED_BRANCHES: list[tuple[str, str, str, str, str, str, float, float]] = [
    ("SCR", "Scranton Regional Warehouse", "Scranton", "PA", "WAREHOUSE", "ONLINE", 41.4090, -75.6624),
    ("NYC", "Corporate HQ & Distribution Hub", "New York", "NY", "HUB", "ONLINE", 40.7128, -74.0060),
    ("STM", "Stamford Branch", "Stamford", "CT", "BRANCH", "ONLINE", 41.0534, -73.5387),
    ("NSH", "Nashua Branch", "Nashua", "NH", "BRANCH", "ONLINE", 42.7654, -71.4676),
    ("UTC", "Utica Branch", "Utica", "NY", "BRANCH", "ONLINE", 43.1009, -75.2327),
    ("ALB", "Albany Logistics Hub", "Albany", "NY", "HUB", "ONLINE", 42.6526, -73.7562),
]

<<<<<<< HEAD
=======
PAPER_GRADES: tuple[str, ...] = (
    "20lb Copy Paper (Letter)",
    "Cardstock 110lb (Ivory)",
    "Glossy Brochure Stock",
    "Recycled Bond 24lb",
    "Laser Printer Paper 28lb",
    "Archival Legal Pads",
)

# Specific (branch_code, paper_grade) overrides: (on_hand, daily_burn, safety_stock, reorder_point)
SEED_INVENTORY_OVERRIDES: dict[tuple[str, str], tuple[int, float, int, int]] = {
    ("STM", "20lb Copy Paper (Letter)"): (80, 58.0, 140, 240),      # CRITICAL (~1.4d, no incoming)
    ("NSH", "Glossy Brochure Stock"): (45, 50.0, 130, 230),         # CRITICAL (~2.4d, 300 DELAYED)
    ("UTC", "Laser Printer Paper 28lb"): (144, 40.0, 120, 220),     # WARNING (~3.6d, no incoming)
    ("NYC", "Archival Legal Pads"): (190, 45.0, 130, 240),          # WARNING (~4.2d, no incoming)
    ("NYC", "20lb Copy Paper (Letter)"): (520, 65.0, 200, 360),     # HEALTHY (420 IN_TRANSIT)
    ("STM", "Cardstock 110lb (Ivory)"): (360, 36.0, 120, 220),      # HEALTHY (180 PACKED)
    ("UTC", "Recycled Bond 24lb"): (320, 35.0, 120, 210),           # HEALTHY (250 OUT_FOR_DELIVERY)
    ("SCR", "Archival Legal Pads"): (680, 35.0, 180, 320),          # HEALTHY (150 ORDERED)
    ("NSH", "Laser Printer Paper 28lb"): (260, 42.0, 130, 230),     # HEALTHY (500 AT_HUB)
}

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

def utc_now_iso(offset_minutes: int = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(minutes=offset_minutes)).isoformat()


class ShipmentRepository:
    """SQLite persistence layer for Dunder Mifflin branches, shipments, and audit events."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        parent = os.path.dirname(os.path.abspath(db_path))
        if parent:
            os.makedirs(parent, exist_ok=True)
        self._init_schema()
        self._seed_if_empty()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS branches (
                    code TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    city TEXT NOT NULL,
                    state TEXT NOT NULL,
                    role TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'ONLINE',
                    lat REAL NOT NULL,
                    lng REAL NOT NULL
                );

                CREATE TABLE IF NOT EXISTS shipments (
                    id TEXT PRIMARY KEY,
                    tracking_code TEXT UNIQUE NOT NULL,
                    origin_branch TEXT NOT NULL,
                    destination_branch TEXT NOT NULL,
                    current_branch TEXT NOT NULL,
                    paper_grade TEXT NOT NULL,
                    quantity_reams INTEGER NOT NULL,
                    weight_kg REAL NOT NULL,
                    status TEXT NOT NULL,
                    priority TEXT NOT NULL,
                    carrier_unit TEXT NOT NULL,
                    progress_pct INTEGER NOT NULL,
                    delay_minutes INTEGER NOT NULL DEFAULT 0,
                    eta_iso TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS shipment_events (
                    id TEXT PRIMARY KEY,
                    shipment_id TEXT NOT NULL,
                    tracking_code TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    previous_status TEXT,
                    new_status TEXT NOT NULL,
                    location_branch TEXT NOT NULL,
                    message TEXT NOT NULL,
                    source TEXT NOT NULL,
                    metadata_json TEXT NOT NULL DEFAULT '{}',
                    timestamp TEXT NOT NULL,
                    FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
                );

<<<<<<< HEAD
                CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
                CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_code);
                CREATE INDEX IF NOT EXISTS idx_events_shipment ON shipment_events(shipment_id, timestamp DESC);

=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                CREATE TABLE IF NOT EXISTS branch_inventory (
                    id TEXT PRIMARY KEY,
                    branch_code TEXT NOT NULL,
                    paper_grade TEXT NOT NULL,
                    on_hand_reams INTEGER NOT NULL,
<<<<<<< HEAD
                    reserved_reams INTEGER NOT NULL DEFAULT 0,
                    reorder_point_reams INTEGER NOT NULL,
                    max_capacity_reams INTEGER NOT NULL,
                    lead_time_hours REAL NOT NULL,
                    updated_at TEXT NOT NULL,
                    UNIQUE(branch_code, paper_grade)
                );

                CREATE TABLE IF NOT EXISTS inventory_consumption_history (
                    id TEXT PRIMARY KEY,
                    branch_code TEXT NOT NULL,
                    paper_grade TEXT NOT NULL,
                    day_date TEXT NOT NULL,
                    reams_consumed INTEGER NOT NULL,
                    source TEXT NOT NULL DEFAULT 'SEED',
                    created_at TEXT NOT NULL,
                    UNIQUE(branch_code, paper_grade, day_date)
                );

                CREATE TABLE IF NOT EXISTS restock_recommendations (
                    id TEXT PRIMARY KEY,
                    target_branch TEXT NOT NULL,
                    source_branch TEXT NOT NULL,
                    paper_grade TEXT NOT NULL,
                    current_reams INTEGER NOT NULL,
                    inbound_reams INTEGER NOT NULL,
                    recommended_reams INTEGER NOT NULL,
                    safety_stock_reams INTEGER NOT NULL,
                    priority TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    risk_level TEXT NOT NULL,
                    shortage_probability REAL NOT NULL,
                    days_until_stockout REAL,
                    estimated_arrival_hours REAL NOT NULL,
                    status TEXT NOT NULL DEFAULT 'PENDING',
                    dispatched_shipment_id TEXT,
                    dispatched_tracking_code TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS inventory_events (
                    id TEXT PRIMARY KEY,
                    branch_code TEXT NOT NULL,
                    paper_grade TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    delta_reams INTEGER NOT NULL,
                    resulting_reams INTEGER NOT NULL,
                    source TEXT NOT NULL,
                    message TEXT NOT NULL,
                    metadata_json TEXT NOT NULL DEFAULT '{}',
                    timestamp TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_inv_branch ON branch_inventory(branch_code);
                CREATE INDEX IF NOT EXISTS idx_inv_hist_lookup ON inventory_consumption_history(branch_code, paper_grade, day_date);
                CREATE INDEX IF NOT EXISTS idx_rec_status ON restock_recommendations(status, updated_at DESC);
                CREATE INDEX IF NOT EXISTS idx_inv_events_ts ON inventory_events(timestamp DESC);
=======
                    daily_burn_rate REAL NOT NULL,
                    safety_stock INTEGER NOT NULL,
                    reorder_point INTEGER NOT NULL,
                    updated_at TEXT NOT NULL,
                    UNIQUE(branch_code, paper_grade),
                    FOREIGN KEY (branch_code) REFERENCES branches(code) ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
                CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_code);
                CREATE INDEX IF NOT EXISTS idx_events_shipment ON shipment_events(shipment_id, timestamp DESC);
                CREATE INDEX IF NOT EXISTS idx_inventory_branch_grade ON branch_inventory(branch_code, paper_grade);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                """
            )

    def _seed_if_empty(self) -> None:
        with self._connect() as conn:
            branch_count = conn.execute("SELECT COUNT(*) FROM branches").fetchone()[0]
            if branch_count == 0:
                conn.executemany(
                    """
                    INSERT INTO branches (code, name, city, state, role, status, lat, lng)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    SEED_BRANCHES,
                )

            ship_count = conn.execute("SELECT COUNT(*) FROM shipments").fetchone()[0]
            if ship_count == 0:
                seed_shipments = [
                    ("SCR", "NYC", "ALB", "20lb Copy Paper (Letter)", 420, ShipmentStatus.IN_TRANSIT, Priority.URGENT, "DM-TRUCK-01", 58, 0, "Corporate Q4 restock — priority dispatch"),
                    ("SCR", "STM", "SCR", "Cardstock 110lb (Ivory)", 180, ShipmentStatus.PACKED, Priority.EXPRESS, "DM-VAN-04", 25, 0, "Packed by Vance Refrigeration dock team"),
                    ("ALB", "NSH", "ALB", "Glossy Brochure Stock", 300, ShipmentStatus.DELAYED, Priority.URGENT, "DM-TRUCK-09", 45, 38, "I-90 bottleneck near Albany interchange"),
                    ("SCR", "UTC", "UTC", "Recycled Bond 24lb", 250, ShipmentStatus.OUT_FOR_DELIVERY, Priority.STANDARD, "DM-VAN-02", 90, 0, "Out with local courier"),
                    ("NYC", "SCR", "NYC", "Archival Legal Pads", 150, ShipmentStatus.ORDERED, Priority.STANDARD, "DM-TRUCK-03", 10, 0, "Awaiting manifest sign-off"),
                    ("SCR", "NSH", "ALB", "Laser Printer Paper 28lb", 500, ShipmentStatus.AT_HUB, Priority.EXPRESS, "DM-TRUCK-05", 72, 12, "Sorted at Albany Hub"),
                    ("STM", "NYC", "NYC", "20lb Copy Paper (Legal)", 220, ShipmentStatus.DELIVERED, Priority.STANDARD, "DM-VAN-07", 100, 0, "Signed by reception at Corporate HQ"),
                ]
                for idx, (orig, dest, curr, grade, reams, status, prio, unit, pct, delay, note) in enumerate(seed_shipments, start=1):
                    ship_id = str(uuid.uuid4())
                    tracking = f"DM-2026-{idx:04d}"
                    now = utc_now_iso(-20 * (8 - idx))
                    eta = utc_now_iso(180 + delay)
                    weight = round(reams * 2.27, 1)
                    conn.execute(
                        """
                        INSERT INTO shipments (
                            id, tracking_code, origin_branch, destination_branch, current_branch,
                            paper_grade, quantity_reams, weight_kg, status, priority, carrier_unit,
                            progress_pct, delay_minutes, eta_iso, notes, created_at, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            ship_id, tracking, orig, dest, curr, grade, reams, weight,
                            status.value, prio.value, unit, pct, delay, eta, note, now, now,
                        ),
                    )
                    conn.execute(
                        """
                        INSERT INTO shipment_events (
                            id, shipment_id, tracking_code, event_type, previous_status,
                            new_status, location_branch, message, source, metadata_json, timestamp
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(uuid.uuid4()), ship_id, tracking, "STATUS_CHANGE", None,
                            status.value, curr, note, "SEED", json.dumps({"seeded": True}), now,
                        ),
                    )

            inv_count = conn.execute("SELECT COUNT(*) FROM branch_inventory").fetchone()[0]
            if inv_count == 0:
<<<<<<< HEAD
                self._seed_inventory(conn)

    def _seed_inventory(self, conn: sqlite3.Connection) -> None:
        """Seed 6 branches x 7 paper grades inventory and 14-day historical consumption."""
        now_dt = datetime.now(timezone.utc)
        now_iso = now_dt.isoformat()

        # Baseline daily demand and starting stock tuned to produce realistic CP2 scenarios
        branch_scale = {
            "SCR": {"mult": 1.6, "stock_days": 22.0, "cap": 4000, "lead": 36.0},
            "NYC": {"mult": 1.45, "stock_days": 6.5, "cap": 1800, "lead": 14.0},
            "ALB": {"mult": 1.0, "stock_days": 6.8, "cap": 1400, "lead": 10.0},
            "STM": {"mult": 0.9, "stock_days": 6.4, "cap": 1200, "lead": 12.0},
            "NSH": {"mult": 0.85, "stock_days": 6.2, "cap": 1200, "lead": 16.0},
            "UTC": {"mult": 0.75, "stock_days": 6.5, "cap": 1100, "lead": 11.0},
        }
        grade_base = {
            "20lb Copy Paper (Letter)": 62.0,
            "20lb Copy Paper (Legal)": 36.0,
            "Cardstock 110lb (Ivory)": 28.0,
            "Glossy Brochure Stock": 34.0,
            "Recycled Bond 24lb": 30.0,
            "Laser Printer Paper 28lb": 40.0,
            "Archival Legal Pads": 24.0,
        }
        # Curated overrides (on_hand_reams, trend_per_day) so CP2 highlights urgent + inbound-covered SKUs
        curated: dict[tuple[str, str], tuple[int, float]] = {
            ("NYC", "20lb Copy Paper (Letter)"): (185, 1.8),    # Low on hand, covered by DM-2026-0001 (+420)
            ("NYC", "Cardstock 110lb (Ivory)"): (110, 1.6),     # High/Critical risk, no inbound yet
            ("STM", "Laser Printer Paper 28lb"): (58, 1.9),     # Critical (~1.4d supply), no inbound
            ("STM", "Cardstock 110lb (Ivory)"): (125, 0.7),     # Covered by DM-2026-0002 (+180)
            ("NSH", "Glossy Brochure Stock"): (68, 1.5),        # Critical: inbound DM-2026-0003 is DELAYED
            ("NSH", "20lb Copy Paper (Letter)"): (132, 1.4),    # High risk, no inbound
            ("NSH", "Laser Printer Paper 28lb"): (150, 0.5),    # Covered by DM-2026-0006 (+500)
            ("UTC", "20lb Copy Paper (Letter)"): (88, 1.7),     # Critical (~1.8d supply), no inbound
            ("UTC", "Recycled Bond 24lb"): (115, 0.6),          # Covered by DM-2026-0004 (+250)
            ("ALB", "20lb Copy Paper (Legal)"): (105, 1.3),     # High risk, no inbound
            ("SCR", "Archival Legal Pads"): (890, 0.4),         # Warehouse reserve (covered by DM-2026-0005)
        }

        branch_rows = conn.execute("SELECT code FROM branches ORDER BY code").fetchall()
        for b_row in branch_rows:
            b_code = b_row["code"]
            cfg = branch_scale.get(b_code, {"mult": 0.8, "stock_days": 6.5, "cap": 1200, "lead": 14.0})
            for grade in PAPER_GRADES:
                base_daily = grade_base.get(grade, 30.0) * cfg["mult"]
                override = curated.get((b_code, grade))
                if override:
                    on_hand, trend_slope = override
                else:
                    seed_hash = int(hashlib.md5(f"{b_code}:{grade}".encode()).hexdigest()[:6], 16)
                    jitter = 0.85 + (seed_hash % 35) / 100.0
                    on_hand = int(round(base_daily * cfg["stock_days"] * jitter))
                    trend_slope = ((seed_hash % 9) - 3) * 0.18

                reserved = int(round(base_daily * (0.45 if b_code == "SCR" else 0.25)))
                reorder_pt = int(round(base_daily * (6.0 if b_code == "SCR" else 3.2)))
                item_id = str(uuid.uuid4())
                conn.execute(
                    """
                    INSERT INTO branch_inventory (
                        id, branch_code, paper_grade, on_hand_reams, reserved_reams,
                        reorder_point_reams, max_capacity_reams, lead_time_hours, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        item_id,
                        b_code,
                        grade,
                        on_hand,
                        reserved,
                        reorder_pt,
                        cfg["cap"],
                        cfg["lead"],
                        now_iso,
                    ),
                )

                # Seed 14 completed days of historical consumption (days -14 .. -1)
                seed_num = int(hashlib.md5(f"hist:{b_code}:{grade}".encode()).hexdigest()[:8], 16)
                for offset in range(14, 0, -1):
                    day_dt = now_dt - timedelta(days=offset)
                    day_str = day_dt.date().isoformat()
                    idx = 14 - offset  # 0..13
                    # Weekday vs weekend pattern + deterministic wave + linear trend
                    weekday_factor = 0.72 if day_dt.weekday() >= 5 else 1.08
                    wave = math.sin((idx + (seed_num % 7)) * 0.9) * (base_daily * 0.12)
                    demand_val = max(4, int(round((base_daily + trend_slope * idx + wave) * weekday_factor)))
                    conn.execute(
                        """
                        INSERT INTO inventory_consumption_history (
                            id, branch_code, paper_grade, day_date, reams_consumed, source, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (str(uuid.uuid4()), b_code, grade, day_str, demand_val, "SEED", now_iso),
                    )

        total_seeded = conn.execute("SELECT COALESCE(SUM(on_hand_reams), 0) FROM branch_inventory").fetchone()[0]
        conn.execute(
            """
            INSERT INTO inventory_events (
                id, branch_code, paper_grade, event_type, delta_reams, resulting_reams,
                source, message, metadata_json, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                "SCR",
                "20lb Copy Paper (Letter)",
                "INVENTORY_SEEDED",
                0,
                int(total_seeded),
                "SEED",
                "Initialized 42 branch SKU inventory ledgers with 14-day consumption history",
                json.dumps({"sku_count": 42}),
                now_iso,
            ),
        )

=======
                now_inv = utc_now_iso()
                inventory_rows: list[tuple[str, str, str, int, float, int, int, str]] = []
                for b_idx, branch_tuple in enumerate(SEED_BRANCHES):
                    code = branch_tuple[0]
                    role = branch_tuple[4]
                    is_hub = role in ("WAREHOUSE", "HUB")
                    for g_idx, grade in enumerate(PAPER_GRADES):
                        override = SEED_INVENTORY_OVERRIDES.get((code, grade))
                        if override:
                            on_hand, burn, safety, reorder = override
                        else:
                            base_on_hand = 1250 if is_hub else 560
                            on_hand = base_on_hand + ((b_idx * 110 + g_idx * 75) % 450)
                            burn = float(32 + ((b_idx * 5 + g_idx * 7) % 24))
                            safety = 220 if is_hub else 130
                            reorder = 380 if is_hub else 240
                        inventory_rows.append(
                            (str(uuid.uuid4()), code, grade, on_hand, burn, safety, reorder, now_inv)
                        )
                conn.executemany(
                    """
                    INSERT INTO branch_inventory (
                        id, branch_code, paper_grade, on_hand_reams, daily_burn_rate,
                        safety_stock, reorder_point, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    inventory_rows,
                )

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    @staticmethod
    def _row_to_branch(row: sqlite3.Row) -> Branch:
        return Branch(
            code=row["code"],
            name=row["name"],
            city=row["city"],
            state=row["state"],
            role=row["role"],
            status=BranchStatus(row["status"]),
            lat=row["lat"],
            lng=row["lng"],
        )

    @staticmethod
    def _row_to_shipment(row: sqlite3.Row) -> Shipment:
        return Shipment(
            id=row["id"],
            tracking_code=row["tracking_code"],
            origin_branch=row["origin_branch"],
            destination_branch=row["destination_branch"],
            current_branch=row["current_branch"],
            paper_grade=row["paper_grade"],
            quantity_reams=row["quantity_reams"],
            weight_kg=row["weight_kg"],
            status=ShipmentStatus(row["status"]),
            priority=Priority(row["priority"]),
            carrier_unit=row["carrier_unit"],
            progress_pct=row["progress_pct"],
            delay_minutes=row["delay_minutes"],
            eta_iso=row["eta_iso"],
            notes=row["notes"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_event(row: sqlite3.Row) -> ShipmentEvent:
        return ShipmentEvent(
            id=row["id"],
            shipment_id=row["shipment_id"],
            tracking_code=row["tracking_code"],
            event_type=row["event_type"],
            previous_status=row["previous_status"],
            new_status=row["new_status"],
            location_branch=row["location_branch"],
            message=row["message"],
            source=row["source"],
            metadata=json.loads(row["metadata_json"] or "{}"),
            timestamp=row["timestamp"],
        )

    def list_branches(self) -> list[Branch]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM branches ORDER BY code").fetchall()
            return [self._row_to_branch(r) for r in rows]

    def get_branch(self, code: str) -> Branch | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM branches WHERE code = ?", (code.upper(),)).fetchone()
            return self._row_to_branch(row) if row else None

    def update_branch_status(self, code: str, status: BranchStatus) -> Branch | None:
        with self._connect() as conn:
            conn.execute("UPDATE branches SET status = ? WHERE code = ?", (status.value, code.upper()))
            row = conn.execute("SELECT * FROM branches WHERE code = ?", (code.upper(),)).fetchone()
            return self._row_to_branch(row) if row else None

    def list_shipments(
        self,
        status: ShipmentStatus | None = None,
        branch: str | None = None,
        priority: Priority | None = None,
        query: str | None = None,
    ) -> list[Shipment]:
        clauses: list[str] = []
        params: list[Any] = []

        if status:
            clauses.append("status = ?")
            params.append(status.value)
        if branch:
            b = branch.upper()
            clauses.append("(origin_branch = ? OR destination_branch = ? OR current_branch = ?)")
            params.extend([b, b, b])
        if priority:
            clauses.append("priority = ?")
            params.append(priority.value)
        if query:
            like = f"%{query.strip()}%"
            clauses.append("(tracking_code LIKE ? OR paper_grade LIKE ? OR carrier_unit LIKE ? OR notes LIKE ?)")
            params.extend([like, like, like, like])

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        sql = f"SELECT * FROM shipments {where} ORDER BY updated_at DESC"
        with self._connect() as conn:
            rows = conn.execute(sql, params).fetchall()
            return [self._row_to_shipment(r) for r in rows]

    def get_shipment(self, shipment_id: str) -> Shipment | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM shipments WHERE id = ?", (shipment_id,)).fetchone()
            return self._row_to_shipment(row) if row else None

    def get_shipment_by_tracking(self, tracking_code: str) -> Shipment | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM shipments WHERE UPPER(tracking_code) = UPPER(?)", (tracking_code.strip(),)
            ).fetchone()
            return self._row_to_shipment(row) if row else None

    def get_shipment_events(self, shipment_id: str, limit: int = 50) -> list[ShipmentEvent]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY timestamp DESC LIMIT ?",
                (shipment_id, limit),
            ).fetchall()
            return [self._row_to_event(r) for r in rows]

    def list_recent_events(self, limit: int = 40) -> list[ShipmentEvent]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM shipment_events ORDER BY timestamp DESC LIMIT ?",
                (limit,),
            ).fetchall()
            return [self._row_to_event(r) for r in rows]

    def create_shipment(self, req: CreateShipmentRequest) -> tuple[Shipment, ShipmentEvent]:
        origin = req.origin_branch.upper()
        dest = req.destination_branch.upper()
        now = utc_now_iso()
        eta_offset = 120 if req.priority == Priority.URGENT else (180 if req.priority == Priority.EXPRESS else 240)
        eta = utc_now_iso(eta_offset)
        ship_id = str(uuid.uuid4())
        weight = round(req.quantity_reams * 2.27, 1)

        with self._connect() as conn:
            count_row = conn.execute("SELECT COUNT(*) FROM shipments").fetchone()[0]
            tracking = f"DM-2026-{count_row + 1:04d}"
            # Ensure uniqueness even after deletions
            while conn.execute("SELECT 1 FROM shipments WHERE tracking_code = ?", (tracking,)).fetchone():
                count_row += 1
                tracking = f"DM-2026-{count_row + 1:04d}"

            conn.execute(
                """
                INSERT INTO shipments (
                    id, tracking_code, origin_branch, destination_branch, current_branch,
                    paper_grade, quantity_reams, weight_kg, status, priority, carrier_unit,
                    progress_pct, delay_minutes, eta_iso, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ship_id, tracking, origin, dest, origin,
                    req.paper_grade, req.quantity_reams, weight,
                    ShipmentStatus.ORDERED.value, req.priority.value, req.carrier_unit,
                    STATUS_PROGRESS_DEFAULTS[ShipmentStatus.ORDERED], 0, eta, req.notes, now, now,
                ),
            )

            event_id = str(uuid.uuid4())
            msg = req.notes or f"Order created at {origin} bound for {dest} ({req.quantity_reams} reams)"
            conn.execute(
                """
                INSERT INTO shipment_events (
                    id, shipment_id, tracking_code, event_type, previous_status,
                    new_status, location_branch, message, source, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id, ship_id, tracking, "SHIPMENT_CREATED", None,
                    ShipmentStatus.ORDERED.value, origin, msg, "OPERATOR",
                    json.dumps({"paper_grade": req.paper_grade, "quantity_reams": req.quantity_reams}),
                    now,
                ),
            )

            ship_row = conn.execute("SELECT * FROM shipments WHERE id = ?", (ship_id,)).fetchone()
            ev_row = conn.execute("SELECT * FROM shipment_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_shipment(ship_row), self._row_to_event(ev_row)

    def update_shipment_status(
        self,
        shipment_id: str,
        new_status: ShipmentStatus,
        location_branch: str | None = None,
        progress_pct: int | None = None,
        delay_minutes: int | None = None,
        message: str = "",
        source: str = "OPERATOR",
        metadata: dict[str, Any] | None = None,
    ) -> tuple[Shipment, ShipmentEvent] | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM shipments WHERE id = ?", (shipment_id,)).fetchone()
            if not row:
                return None

            prev_status = row["status"]
            curr_branch = (location_branch or row["current_branch"]).upper()
            if new_status == ShipmentStatus.DELIVERED:
                curr_branch = row["destination_branch"]

            pct = progress_pct if progress_pct is not None else max(
                row["progress_pct"] if new_status != ShipmentStatus.CANCELLED else 0,
                STATUS_PROGRESS_DEFAULTS[new_status],
            )
            if new_status == ShipmentStatus.DELIVERED:
                pct = 100

            delay = delay_minutes if delay_minutes is not None else row["delay_minutes"]
            if new_status == ShipmentStatus.DELIVERED:
                delay = row["delay_minutes"]

            now = utc_now_iso()
            event_msg = message.strip() or f"Status transitioned {prev_status} -> {new_status.value} at {curr_branch}"

            conn.execute(
                """
                UPDATE shipments
                SET status = ?, current_branch = ?, progress_pct = ?, delay_minutes = ?,
                    notes = CASE WHEN ? != '' THEN ? ELSE notes END,
                    updated_at = ?
                WHERE id = ?
                """,
                (new_status.value, curr_branch, pct, delay, message.strip(), event_msg, now, shipment_id),
            )

            event_id = str(uuid.uuid4())
            ev_type = "ALERT_DELAY" if new_status == ShipmentStatus.DELAYED else "STATUS_CHANGE"
            conn.execute(
                """
                INSERT INTO shipment_events (
                    id, shipment_id, tracking_code, event_type, previous_status,
                    new_status, location_branch, message, source, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id, shipment_id, row["tracking_code"], ev_type, prev_status,
                    new_status.value, curr_branch, event_msg, source,
                    json.dumps(metadata or {}), now,
                ),
            )

            ship_row = conn.execute("SELECT * FROM shipments WHERE id = ?", (shipment_id,)).fetchone()
            ev_row = conn.execute("SELECT * FROM shipment_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_shipment(ship_row), self._row_to_event(ev_row)

    def get_overview(self) -> OverviewMetrics:
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_shipments,
                    SUM(CASE WHEN status NOT IN ('DELIVERED', 'CANCELLED') THEN 1 ELSE 0 END) AS active_shipments,
                    SUM(CASE WHEN status IN ('IN_TRANSIT', 'AT_HUB', 'OUT_FOR_DELIVERY') THEN 1 ELSE 0 END) AS in_transit,
                    SUM(CASE WHEN status = 'DELAYED' THEN 1 ELSE 0 END) AS delayed,
                    SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) AS delivered,
                    COALESCE(SUM(quantity_reams), 0) AS total_reams,
                    COALESCE(AVG(delay_minutes), 0.0) AS avg_delay_minutes
                FROM shipments
                """
            ).fetchone()
            b_row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_branches,
                    SUM(CASE WHEN status = 'ONLINE' THEN 1 ELSE 0 END) AS online_branches
                FROM branches
                """
            ).fetchone()

            return OverviewMetrics(
                total_shipments=row["total_shipments"] or 0,
                active_shipments=row["active_shipments"] or 0,
                in_transit=row["in_transit"] or 0,
                delayed=row["delayed"] or 0,
                delivered=row["delivered"] or 0,
                total_reams=row["total_reams"] or 0,
                avg_delay_minutes=round(float(row["avg_delay_minutes"] or 0.0), 1),
                online_branches=b_row["online_branches"] or 0,
                total_branches=b_row["total_branches"] or 0,
            )

    @staticmethod
<<<<<<< HEAD
    def _row_to_inventory_item(row: sqlite3.Row) -> InventoryItem:
        return InventoryItem(
=======
    def _row_to_inventory(row: sqlite3.Row) -> InventoryRecord:
        return InventoryRecord(
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
            id=row["id"],
            branch_code=row["branch_code"],
            paper_grade=row["paper_grade"],
            on_hand_reams=row["on_hand_reams"],
<<<<<<< HEAD
            reserved_reams=row["reserved_reams"],
            reorder_point_reams=row["reorder_point_reams"],
            max_capacity_reams=row["max_capacity_reams"],
            lead_time_hours=row["lead_time_hours"],
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_recommendation(row: sqlite3.Row) -> RestockRecommendation:
        return RestockRecommendation(
            id=row["id"],
            target_branch=row["target_branch"],
            source_branch=row["source_branch"],
            paper_grade=row["paper_grade"],
            current_reams=row["current_reams"],
            inbound_reams=row["inbound_reams"],
            recommended_reams=row["recommended_reams"],
            safety_stock_reams=row["safety_stock_reams"],
            priority=Priority(row["priority"]),
            reason=row["reason"],
            risk_level=RiskLevel(row["risk_level"]),
            shortage_probability=row["shortage_probability"],
            days_until_stockout=row["days_until_stockout"],
            estimated_arrival_hours=row["estimated_arrival_hours"],
            status=RecommendationStatus(row["status"]),
            dispatched_shipment_id=row["dispatched_shipment_id"],
            dispatched_tracking_code=row["dispatched_tracking_code"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    @staticmethod
    def _row_to_inventory_event(row: sqlite3.Row) -> InventoryEvent:
        return InventoryEvent(
            id=row["id"],
            branch_code=row["branch_code"],
            paper_grade=row["paper_grade"],
            event_type=row["event_type"],
            delta_reams=row["delta_reams"],
            resulting_reams=row["resulting_reams"],
            source=row["source"],
            message=row["message"],
            metadata=json.loads(row["metadata_json"] or "{}"),
            timestamp=row["timestamp"],
        )

    def list_inventory(self, branch_code: str | None = None) -> list[InventoryItem]:
        with self._connect() as conn:
            if branch_code:
                rows = conn.execute(
                    "SELECT * FROM branch_inventory WHERE branch_code = ? ORDER BY paper_grade",
                    (branch_code.upper(),),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM branch_inventory ORDER BY branch_code, paper_grade"
                ).fetchall()
            return [self._row_to_inventory_item(r) for r in rows]

    def get_inventory_item(self, branch_code: str, paper_grade: str) -> InventoryItem | None:
=======
            daily_burn_rate=row["daily_burn_rate"],
            safety_stock=row["safety_stock"],
            reorder_point=row["reorder_point"],
            updated_at=row["updated_at"],
        )

    def list_inventory(self) -> list[InventoryRecord]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM branch_inventory ORDER BY branch_code, paper_grade"
            ).fetchall()
            return [self._row_to_inventory(r) for r in rows]

    def get_inventory_item(self, branch_code: str, paper_grade: str) -> InventoryRecord | None:
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (branch_code.upper(), paper_grade),
            ).fetchone()
<<<<<<< HEAD
            return self._row_to_inventory_item(row) if row else None

    def get_consumption_history(
        self, branch_code: str, paper_grade: str, days: int = 14
    ) -> list[ConsumptionPoint]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT day_date, reams_consumed
                FROM inventory_consumption_history
                WHERE branch_code = ? AND paper_grade = ?
                ORDER BY day_date DESC
                LIMIT ?
                """,
                (branch_code.upper(), paper_grade, days),
            ).fetchall()
            return [
                ConsumptionPoint(date=r["day_date"], reams_consumed=r["reams_consumed"])
                for r in reversed(rows)
            ]

    def get_all_consumption_history(self, days: int = 14) -> dict[tuple[str, str], list[ConsumptionPoint]]:
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days + 1)).date().isoformat()
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT branch_code, paper_grade, day_date, reams_consumed
                FROM inventory_consumption_history
                WHERE day_date >= ?
                ORDER BY day_date ASC
                """,
                (cutoff,),
            ).fetchall()
        grouped: dict[tuple[str, str], list[ConsumptionPoint]] = {}
        for r in rows:
            key = (r["branch_code"], r["paper_grade"])
            grouped.setdefault(key, []).append(
                ConsumptionPoint(date=r["day_date"], reams_consumed=r["reams_consumed"])
            )
        return {k: v[-days:] for k, v in grouped.items()}

    def record_consumption(
        self,
        branch_code: str,
        paper_grade: str,
        reams_consumed: int,
        source: str = "OPERATOR",
        note: str = "",
        metadata: dict[str, Any] | None = None,
    ) -> tuple[InventoryItem, InventoryEvent] | None:
        b_code = branch_code.upper()
        now_dt = datetime.now(timezone.utc)
        now_iso = now_dt.isoformat()
        today_str = now_dt.date().isoformat()

        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (b_code, paper_grade),
            ).fetchone()
            if not row:
                return None

            current_on_hand = int(row["on_hand_reams"])
            actual_consumed = min(current_on_hand, reams_consumed) if current_on_hand > 0 else 0
            new_on_hand = max(0, current_on_hand - reams_consumed)

            conn.execute(
                "UPDATE branch_inventory SET on_hand_reams = ?, updated_at = ? WHERE id = ?",
                (new_on_hand, now_iso, row["id"]),
            )

            hist_row = conn.execute(
                """
                SELECT id, reams_consumed FROM inventory_consumption_history
                WHERE branch_code = ? AND paper_grade = ? AND day_date = ?
                """,
                (b_code, paper_grade, today_str),
            ).fetchone()
            if hist_row:
                conn.execute(
                    "UPDATE inventory_consumption_history SET reams_consumed = ?, source = ? WHERE id = ?",
                    (int(hist_row["reams_consumed"]) + reams_consumed, source, hist_row["id"]),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO inventory_consumption_history (
                        id, branch_code, paper_grade, day_date, reams_consumed, source, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (str(uuid.uuid4()), b_code, paper_grade, today_str, reams_consumed, source, now_iso),
                )

            event_id = str(uuid.uuid4())
            msg = note.strip() or (
                f"Consumed {reams_consumed} reams of {paper_grade} at {b_code} "
                f"(remaining: {new_on_hand} reams)"
            )
            conn.execute(
                """
                INSERT INTO inventory_events (
                    id, branch_code, paper_grade, event_type, delta_reams, resulting_reams,
                    source, message, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id,
                    b_code,
                    paper_grade,
                    "CONSUMPTION",
                    -actual_consumed,
                    new_on_hand,
                    source,
                    msg,
                    json.dumps(metadata or {"requested_reams": reams_consumed}),
                    now_iso,
                ),
            )
            inv_row = conn.execute("SELECT * FROM branch_inventory WHERE id = ?", (row["id"],)).fetchone()
            ev_row = conn.execute("SELECT * FROM inventory_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_inventory_item(inv_row), self._row_to_inventory_event(ev_row)

    def transfer_outbound_inventory(
        self,
        branch_code: str,
        paper_grade: str,
        reams_shipped: int,
        tracking_code: str,
        destination_branch: str,
    ) -> tuple[InventoryItem, InventoryEvent] | None:
        """Decrement source warehouse stock on restock dispatch without skewing customer demand history."""
        b_code = branch_code.upper()
        now_iso = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (b_code, paper_grade),
            ).fetchone()
            if not row:
                return None

            current = int(row["on_hand_reams"])
            actual = min(current, reams_shipped)
            new_on_hand = max(0, current - reams_shipped)
            conn.execute(
                "UPDATE branch_inventory SET on_hand_reams = ?, updated_at = ? WHERE id = ?",
                (new_on_hand, now_iso, row["id"]),
            )
            event_id = str(uuid.uuid4())
            msg = (
                f"Dispatched {tracking_code}: -{actual} reams {paper_grade} from {b_code} "
                f"to {destination_branch.upper()}"
            )
            conn.execute(
                """
                INSERT INTO inventory_events (
                    id, branch_code, paper_grade, event_type, delta_reams, resulting_reams,
                    source, message, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id,
                    b_code,
                    paper_grade,
                    "OUTBOUND_TRANSFER",
                    -actual,
                    new_on_hand,
                    "RESTOCK_DISPATCH",
                    msg,
                    json.dumps({"tracking_code": tracking_code, "destination_branch": destination_branch.upper()}),
                    now_iso,
                ),
            )
            inv_row = conn.execute("SELECT * FROM branch_inventory WHERE id = ?", (row["id"],)).fetchone()
            ev_row = conn.execute("SELECT * FROM inventory_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_inventory_item(inv_row), self._row_to_inventory_event(ev_row)

    def receive_inventory(
        self,
        branch_code: str,
        paper_grade: str,
        reams_added: int,
        source: str = "SHIPMENT_DELIVERY",
        message: str = "",
        metadata: dict[str, Any] | None = None,
    ) -> tuple[InventoryItem, InventoryEvent] | None:
        b_code = branch_code.upper()
        now_iso = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (b_code, paper_grade),
            ).fetchone()
            if not row:
                return None

            new_on_hand = int(row["on_hand_reams"]) + reams_added
            conn.execute(
                "UPDATE branch_inventory SET on_hand_reams = ?, updated_at = ? WHERE id = ?",
                (new_on_hand, now_iso, row["id"]),
            )
            event_id = str(uuid.uuid4())
            msg = message.strip() or f"Received +{reams_added} reams of {paper_grade} at {b_code}"
            conn.execute(
                """
                INSERT INTO inventory_events (
                    id, branch_code, paper_grade, event_type, delta_reams, resulting_reams,
                    source, message, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id,
                    b_code,
                    paper_grade,
                    "INVENTORY_RECEIPT",
                    reams_added,
                    new_on_hand,
                    source,
                    msg,
                    json.dumps(metadata or {}),
                    now_iso,
                ),
            )
            inv_row = conn.execute("SELECT * FROM branch_inventory WHERE id = ?", (row["id"],)).fetchone()
            ev_row = conn.execute("SELECT * FROM inventory_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_inventory_item(inv_row), self._row_to_inventory_event(ev_row)
=======
            return self._row_to_inventory(row) if row else None
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

    def adjust_inventory(
        self,
        branch_code: str,
        paper_grade: str,
<<<<<<< HEAD
        on_hand_reams: int | None = None,
        reorder_point_reams: int | None = None,
        note: str = "",
    ) -> tuple[InventoryItem, InventoryEvent] | None:
        b_code = branch_code.upper()
        now_iso = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (b_code, paper_grade),
            ).fetchone()
            if not row:
                return None

            prev_on_hand = int(row["on_hand_reams"])
            new_on_hand = on_hand_reams if on_hand_reams is not None else prev_on_hand
            new_rop = (
                reorder_point_reams
                if reorder_point_reams is not None
                else int(row["reorder_point_reams"])
            )
            conn.execute(
                """
                UPDATE branch_inventory
                SET on_hand_reams = ?, reorder_point_reams = ?, updated_at = ?
                WHERE id = ?
                """,
                (new_on_hand, new_rop, now_iso, row["id"]),
            )
            event_id = str(uuid.uuid4())
            delta = new_on_hand - prev_on_hand
            msg = note.strip() or (
                f"Adjusted {paper_grade} at {b_code}: on_hand={new_on_hand}, reorder_point={new_rop}"
            )
            conn.execute(
                """
                INSERT INTO inventory_events (
                    id, branch_code, paper_grade, event_type, delta_reams, resulting_reams,
                    source, message, metadata_json, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event_id,
                    b_code,
                    paper_grade,
                    "INVENTORY_ADJUSTED",
                    delta,
                    new_on_hand,
                    "OPERATOR",
                    msg,
                    json.dumps({"reorder_point_reams": new_rop}),
                    now_iso,
                ),
            )
            inv_row = conn.execute("SELECT * FROM branch_inventory WHERE id = ?", (row["id"],)).fetchone()
            ev_row = conn.execute("SELECT * FROM inventory_events WHERE id = ?", (event_id,)).fetchone()
            return self._row_to_inventory_item(inv_row), self._row_to_inventory_event(ev_row)

    def list_inventory_events(self, limit: int = 40) -> list[InventoryEvent]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT * FROM inventory_events ORDER BY timestamp DESC LIMIT ?",
                (limit,),
            ).fetchall()
            return [self._row_to_inventory_event(r) for r in rows]

    def list_recommendations(
        self,
        status: RecommendationStatus | None = None,
        branch: str | None = None,
        priority: Priority | None = None,
    ) -> list[RestockRecommendation]:
        clauses: list[str] = []
        params: list[Any] = []
        if status:
            clauses.append("status = ?")
            params.append(status.value)
        if branch:
            clauses.append("target_branch = ?")
            params.append(branch.upper())
        if priority:
            clauses.append("priority = ?")
            params.append(priority.value)
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        sql = f"SELECT * FROM restock_recommendations {where} ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'DISPATCHED' THEN 1 ELSE 2 END, shortage_probability DESC, updated_at DESC"
        with self._connect() as conn:
            rows = conn.execute(sql, params).fetchall()
            return [self._row_to_recommendation(r) for r in rows]

    def get_recommendation(self, rec_id: str) -> RestockRecommendation | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM restock_recommendations WHERE id = ?", (rec_id,)
            ).fetchone()
            return self._row_to_recommendation(row) if row else None

    def sync_recommendations(self, computed: list[RestockRecommendation]) -> list[RestockRecommendation]:
        """Persist current recommendations while preserving stable PENDING IDs and DISPATCHED audit rows."""
        now_iso = utc_now_iso()
        computed_by_key = {(r.target_branch, r.paper_grade): r for r in computed}

        with self._connect() as conn:
            existing_pending = conn.execute(
                "SELECT * FROM restock_recommendations WHERE status = 'PENDING'"
            ).fetchall()
            existing_pending_map = {
                (r["target_branch"], r["paper_grade"]): r for r in existing_pending
            }

            dismissed_rows = conn.execute(
                "SELECT target_branch, paper_grade FROM restock_recommendations WHERE status = 'DISMISSED'"
            ).fetchall()
            dismissed_keys = {(r["target_branch"], r["paper_grade"]) for r in dismissed_rows}

            # Remove PENDING rows that are no longer at risk
            for key, row in existing_pending_map.items():
                if key not in computed_by_key:
                    conn.execute("DELETE FROM restock_recommendations WHERE id = ?", (row["id"],))

            # Upsert computed recommendations
            for key, rec in computed_by_key.items():
                existing = existing_pending_map.get(key)
                if existing:
                    conn.execute(
                        """
                        UPDATE restock_recommendations
                        SET source_branch = ?, current_reams = ?, inbound_reams = ?,
                            recommended_reams = ?, safety_stock_reams = ?, priority = ?,
                            reason = ?, risk_level = ?, shortage_probability = ?,
                            days_until_stockout = ?, estimated_arrival_hours = ?, updated_at = ?
                        WHERE id = ?
                        """,
                        (
                            rec.source_branch,
                            rec.current_reams,
                            rec.inbound_reams,
                            rec.recommended_reams,
                            rec.safety_stock_reams,
                            rec.priority.value,
                            rec.reason,
                            rec.risk_level.value,
                            rec.shortage_probability,
                            rec.days_until_stockout,
                            rec.estimated_arrival_hours,
                            now_iso,
                            existing["id"],
                        ),
                    )
                else:
                    if key in dismissed_keys and rec.risk_level != RiskLevel.CRITICAL:
                        continue
                    conn.execute(
                        """
                        INSERT INTO restock_recommendations (
                            id, target_branch, source_branch, paper_grade, current_reams,
                            inbound_reams, recommended_reams, safety_stock_reams, priority,
                            reason, risk_level, shortage_probability, days_until_stockout,
                            estimated_arrival_hours, status, dispatched_shipment_id,
                            dispatched_tracking_code, created_at, updated_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            rec.id,
                            rec.target_branch,
                            rec.source_branch,
                            rec.paper_grade,
                            rec.current_reams,
                            rec.inbound_reams,
                            rec.recommended_reams,
                            rec.safety_stock_reams,
                            rec.priority.value,
                            rec.reason,
                            rec.risk_level.value,
                            rec.shortage_probability,
                            rec.days_until_stockout,
                            rec.estimated_arrival_hours,
                            RecommendationStatus.PENDING.value,
                            None,
                            None,
                            now_iso,
                            now_iso,
                        ),
                    )

        return self.list_recommendations()

    def mark_recommendation_dispatched(
        self,
        rec_id: str,
        shipment_id: str,
        tracking_code: str,
        source_branch: str,
        quantity_reams: int,
        priority: Priority,
    ) -> RestockRecommendation | None:
        now_iso = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM restock_recommendations WHERE id = ?", (rec_id,)
            ).fetchone()
            if not row:
                return None
            conn.execute(
                """
                UPDATE restock_recommendations
                SET status = 'DISPATCHED', source_branch = ?, recommended_reams = ?,
                    priority = ?, dispatched_shipment_id = ?, dispatched_tracking_code = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                (
                    source_branch.upper(),
                    quantity_reams,
                    priority.value,
                    shipment_id,
                    tracking_code,
                    now_iso,
                    rec_id,
                ),
            )
            updated = conn.execute(
                "SELECT * FROM restock_recommendations WHERE id = ?", (rec_id,)
            ).fetchone()
            return self._row_to_recommendation(updated) if updated else None

    def mark_recommendation_dismissed(self, rec_id: str) -> RestockRecommendation | None:
        now_iso = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM restock_recommendations WHERE id = ?", (rec_id,)
            ).fetchone()
            if not row:
                return None
            conn.execute(
                "UPDATE restock_recommendations SET status = 'DISMISSED', updated_at = ? WHERE id = ?",
                (now_iso, rec_id),
            )
            updated = conn.execute(
                "SELECT * FROM restock_recommendations WHERE id = ?", (rec_id,)
            ).fetchone()
            return self._row_to_recommendation(updated) if updated else None
=======
        delta_reams: int,
        burn_rate_multiplier: float | None = None,
    ) -> InventoryRecord:
        """Adjust on_hand_reams (and optionally burn rate) for a branch/grade, upserting if missing."""
        code = branch_code.upper()
        now = utc_now_iso()
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (code, paper_grade),
            ).fetchone()
            if not row:
                new_id = str(uuid.uuid4())
                initial_on_hand = max(0, delta_reams)
                burn = 35.0 * (burn_rate_multiplier if burn_rate_multiplier and burn_rate_multiplier > 0 else 1.0)
                conn.execute(
                    """
                    INSERT INTO branch_inventory (
                        id, branch_code, paper_grade, on_hand_reams, daily_burn_rate,
                        safety_stock, reorder_point, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (new_id, code, paper_grade, initial_on_hand, round(burn, 1), 130, 240, now),
                )
            else:
                new_on_hand = max(0, int(row["on_hand_reams"]) + delta_reams)
                new_burn = float(row["daily_burn_rate"])
                if burn_rate_multiplier and burn_rate_multiplier > 0:
                    new_burn = round(max(5.0, new_burn * burn_rate_multiplier), 1)
                conn.execute(
                    """
                    UPDATE branch_inventory
                    SET on_hand_reams = ?, daily_burn_rate = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (new_on_hand, new_burn, now, row["id"]),
                )
            updated = conn.execute(
                "SELECT * FROM branch_inventory WHERE branch_code = ? AND paper_grade = ?",
                (code, paper_grade),
            ).fetchone()
            assert updated is not None
            return self._row_to_inventory(updated)
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
