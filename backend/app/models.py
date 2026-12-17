from __future__ import annotations

from enum import Enum
from typing import Any
from pydantic import BaseModel, Field


class ShipmentStatus(str, Enum):
    ORDERED = "ORDERED"
    PACKED = "PACKED"
    IN_TRANSIT = "IN_TRANSIT"
    AT_HUB = "AT_HUB"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELAYED = "DELAYED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"


class Priority(str, Enum):
    STANDARD = "STANDARD"
    EXPRESS = "EXPRESS"
    URGENT = "URGENT"


class BranchStatus(str, Enum):
    ONLINE = "ONLINE"
    DEGRADED = "DEGRADED"
    OFFLINE = "OFFLINE"


class Branch(BaseModel):
    code: str
    name: str
    city: str
    state: str
    role: str  # WAREHOUSE | HUB | BRANCH
    status: BranchStatus = BranchStatus.ONLINE
    lat: float
    lng: float


class Shipment(BaseModel):
    id: str
    tracking_code: str
    origin_branch: str
    destination_branch: str
    current_branch: str
    paper_grade: str
    quantity_reams: int
    weight_kg: float
    status: ShipmentStatus
    priority: Priority
    carrier_unit: str
    progress_pct: int = Field(ge=0, le=100)
    delay_minutes: int = Field(ge=0, default=0)
    eta_iso: str
    notes: str = ""
    created_at: str
    updated_at: str


class ShipmentEvent(BaseModel):
    id: str
    shipment_id: str
    tracking_code: str
    event_type: str
    previous_status: str | None = None
    new_status: str
    location_branch: str
    message: str
    source: str = "SYSTEM"
    metadata: dict[str, Any] = Field(default_factory=dict)
    timestamp: str


class ShipmentDetail(BaseModel):
    shipment: Shipment
    events: list[ShipmentEvent]


class CreateShipmentRequest(BaseModel):
    origin_branch: str = Field(min_length=2, max_length=16)
    destination_branch: str = Field(min_length=2, max_length=16)
    paper_grade: str = Field(min_length=2, max_length=80)
    quantity_reams: int = Field(gt=0, le=100000)
    priority: Priority = Priority.STANDARD
    carrier_unit: str = Field(default="DM-TRUCK-07", min_length=2, max_length=40)
    notes: str = Field(default="", max_length=300)


class UpdateStatusRequest(BaseModel):
    status: ShipmentStatus
    location_branch: str | None = None
    progress_pct: int | None = Field(default=None, ge=0, le=100)
    delay_minutes: int | None = Field(default=None, ge=0)
    message: str = Field(default="", max_length=300)
    source: str = Field(default="OPERATOR", max_length=32)


class TelemetryIngestRequest(BaseModel):
    tracking_code: str
    status: ShipmentStatus | None = None
    location_branch: str | None = None
    progress_pct: int | None = Field(default=None, ge=0, le=100)
    delay_minutes: int | None = Field(default=None, ge=0)
    message: str = Field(default="Telemetry ping received", max_length=300)
    sensor_data: dict[str, Any] = Field(default_factory=dict)


class UpdateBranchRequest(BaseModel):
    status: BranchStatus


class OverviewMetrics(BaseModel):
    total_shipments: int
    active_shipments: int
    in_transit: int
    delayed: int
    delivered: int
    total_reams: int
    avg_delay_minutes: float
    online_branches: int
    total_branches: int


class InventorySeverity(str, Enum):
    CRITICAL = "CRITICAL"
    WARNING = "WARNING"
    HEALTHY = "HEALTHY"


class InventoryRecord(BaseModel):
    id: str
    branch_code: str
    paper_grade: str
    on_hand_reams: int = Field(ge=0)
    daily_burn_rate: float = Field(gt=0)
    safety_stock: int = Field(ge=0)
    reorder_point: int = Field(ge=0)
    updated_at: str


class InventoryForecast(BaseModel):
    id: str
    branch_code: str
    branch_city: str
    paper_grade: str
    on_hand_reams: int
    incoming_reams: int
    delayed_incoming_reams: int
    daily_burn_rate: float
    safety_stock: int
    reorder_point: int
    days_to_stockout: float
    projected_stockout_iso: str
    severity: InventorySeverity
    updated_at: str


class RestockRecommendation(BaseModel):
    id: str
    branch_code: str
    paper_grade: str
    severity: InventorySeverity
    current_on_hand: int
    incoming_reams: int
    days_to_stockout: float
    recommended_origin: str
    recommended_reams: int
    priority: Priority
    reason: str
    confidence_pct: int = Field(ge=0, le=100)


class RestockRequest(BaseModel):
    branch_code: str = Field(min_length=2, max_length=16)
    paper_grade: str = Field(min_length=2, max_length=80)
    origin_branch: str | None = Field(default=None, min_length=2, max_length=16)
    quantity_reams: int | None = Field(default=None, gt=0, le=100000)
    priority: Priority | None = None


class SimulateDemandRequest(BaseModel):
    branch_code: str | None = Field(default=None, min_length=2, max_length=16)
    paper_grade: str | None = Field(default=None, min_length=2, max_length=80)
    reams_consumed: int | None = Field(default=None, gt=0, le=100000)


class SimulateDemandResponse(BaseModel):
    updated: InventoryForecast
    recommendations: list[RestockRecommendation]
