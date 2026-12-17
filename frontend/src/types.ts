export type ShipmentStatus =
  | 'ORDERED'
  | 'PACKED'
  | 'IN_TRANSIT'
  | 'AT_HUB'
  | 'OUT_FOR_DELIVERY'
  | 'DELAYED'
  | 'DELIVERED'
  | 'CANCELLED';

export type Priority = 'STANDARD' | 'EXPRESS' | 'URGENT';
export type BranchStatus = 'ONLINE' | 'DEGRADED' | 'OFFLINE';

export interface Branch {
  code: string;
  name: string;
  city: string;
  state: string;
  role: string;
  status: BranchStatus;
  lat: number;
  lng: number;
}

export interface Shipment {
  id: string;
  tracking_code: string;
  origin_branch: string;
  destination_branch: string;
  current_branch: string;
  paper_grade: string;
  quantity_reams: number;
  weight_kg: number;
  status: ShipmentStatus;
  priority: Priority;
  carrier_unit: string;
  progress_pct: number;
  delay_minutes: number;
  eta_iso: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ShipmentEvent {
  id: string;
  shipment_id: string;
  tracking_code: string;
  event_type: string;
  previous_status: string | null;
  new_status: string;
  location_branch: string;
  message: string;
  source: string;
  metadata: Record<string, unknown>;
  timestamp: string;
}

export interface ShipmentDetail {
  shipment: Shipment;
  events: ShipmentEvent[];
}

export interface OverviewMetrics {
  total_shipments: number;
  active_shipments: number;
  in_transit: number;
  delayed: number;
  delivered: number;
  total_reams: number;
  avg_delay_minutes: number;
  online_branches: number;
  total_branches: number;
}

export interface SimulatorStatus {
  running: boolean;
  interval_sec: number;
  ticks: number;
}

export interface CreateShipmentPayload {
  origin_branch: string;
  destination_branch: string;
  paper_grade: string;
  quantity_reams: number;
  priority: Priority;
  carrier_unit: string;
  notes: string;
}

<<<<<<< HEAD
export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type RecommendationStatus = 'PENDING' | 'DISPATCHED' | 'DISMISSED';

export interface ConsumptionPoint {
  date: string;
  reams_consumed: number;
}

export interface ForecastPoint {
  day: number;
  date: string;
  projected_reams: number;
  baseline_without_restock: number;
  lower_bound: number;
  upper_bound: number;
  inbound_reams: number;
}

export interface InboundShipmentSummary {
  id: string;
  tracking_code: string;
  origin_branch: string;
  current_branch: string;
  quantity_reams: number;
  status: ShipmentStatus;
  progress_pct: number;
  delay_minutes: number;
  eta_hours: number;
}

export interface InventoryPrediction {
  branch_code: string;
  branch_name: string;
  branch_role: string;
  branch_status: BranchStatus;
  paper_grade: string;
  on_hand_reams: number;
  reserved_reams: number;
  net_available_reams: number;
  inbound_reams: number;
  reorder_point_reams: number;
  safety_stock_reams: number;
  max_capacity_reams: number;
  predicted_daily_demand: number;
  demand_std: number;
  demand_trend_pct: number;
  effective_lead_time_hours: number;
  days_until_stockout: number | null;
  days_until_reorder_breach: number | null;
  shortage_probability: number;
  risk_level: RiskLevel;
  risk_factors: string[];
  inbound_shipments: InboundShipmentSummary[];
  history_14d: ConsumptionPoint[];
  forecast_7d: ForecastPoint[];
=======
export type InventorySeverity = 'CRITICAL' | 'WARNING' | 'HEALTHY';

export interface InventoryForecast {
  id: string;
  branch_code: string;
  branch_city: string;
  paper_grade: string;
  on_hand_reams: number;
  incoming_reams: number;
  delayed_incoming_reams: number;
  daily_burn_rate: number;
  safety_stock: number;
  reorder_point: number;
  days_to_stockout: number;
  projected_stockout_iso: string;
  severity: InventorySeverity;
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  updated_at: string;
}

export interface RestockRecommendation {
  id: string;
<<<<<<< HEAD
  target_branch: string;
  source_branch: string;
  paper_grade: string;
  current_reams: number;
  inbound_reams: number;
  recommended_reams: number;
  safety_stock_reams: number;
  priority: Priority;
  reason: string;
  risk_level: RiskLevel;
  shortage_probability: number;
  days_until_stockout: number | null;
  estimated_arrival_hours: number;
  status: RecommendationStatus;
  dispatched_shipment_id: string | null;
  dispatched_tracking_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryEvent {
  id: string;
  branch_code: string;
  paper_grade: string;
  event_type: string;
  delta_reams: number;
  resulting_reams: number;
  source: string;
  message: string;
  metadata: Record<string, unknown>;
  timestamp: string;
}

export interface InventoryOverview {
  total_skus: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  pending_recommendations: number;
  dispatched_recommendations: number;
  total_recommended_reams: number;
  total_on_hand_reams: number;
  avg_days_of_supply: number;
}

export interface InventorySnapshot {
  overview: InventoryOverview;
  predictions: InventoryPrediction[];
  recommendations: RestockRecommendation[];
}

export interface DispatchRecommendationPayload {
  source_branch?: string;
  quantity_reams?: number;
  priority?: Priority;
  carrier_unit?: string;
  notes?: string;
}

export interface ConsumeInventoryPayload {
  branch_code: string;
  paper_grade: string;
  reams_consumed: number;
  note?: string;
}

export interface AdjustInventoryPayload {
  branch_code: string;
  paper_grade: string;
  on_hand_reams?: number;
  reorder_point_reams?: number;
  note?: string;
=======
  branch_code: string;
  paper_grade: string;
  severity: 'CRITICAL' | 'WARNING';
  current_on_hand: number;
  incoming_reams: number;
  days_to_stockout: number;
  recommended_origin: string;
  recommended_reams: number;
  priority: Priority;
  reason: string;
  confidence_pct: number;
}

export interface RestockPayload {
  branch_code: string;
  paper_grade: string;
  origin_branch?: string;
  quantity_reams?: number;
  priority?: Priority;
}

export interface SimulateDemandPayload {
  branch_code?: string;
  paper_grade?: string;
  reams_consumed?: number;
}

export interface SimulateDemandResponse {
  updated: InventoryForecast;
  recommendations: RestockRecommendation[];
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
}
