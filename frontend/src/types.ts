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
  updated_at: string;
}

export interface RestockRecommendation {
  id: string;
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
}
