import type {
<<<<<<< HEAD
  AdjustInventoryPayload,
  Branch,
  BranchStatus,
  ConsumeInventoryPayload,
  CreateShipmentPayload,
  DispatchRecommendationPayload,
  InventoryEvent,
  InventoryPrediction,
  InventorySnapshot,
  OverviewMetrics,
=======
  Branch,
  BranchStatus,
  CreateShipmentPayload,
  InventoryForecast,
  OverviewMetrics,
  RestockPayload,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  RestockRecommendation,
  Shipment,
  ShipmentDetail,
  ShipmentEvent,
  ShipmentStatus,
<<<<<<< HEAD
=======
  SimulateDemandPayload,
  SimulateDemandResponse,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  SimulatorStatus,
} from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getOverview: () => request<OverviewMetrics>('/api/overview'),
  getBranches: () => request<Branch[]>('/api/branches'),
  updateBranchStatus: (code: string, status: BranchStatus) =>
    request<Branch>(`/api/branches/${code}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getShipments: () => request<Shipment[]>('/api/shipments'),
  getShipmentDetail: (id: string) => request<ShipmentDetail>(`/api/shipments/${id}`),
  createShipment: (payload: CreateShipmentPayload) =>
    request<ShipmentDetail>('/api/shipments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateShipmentStatus: (
    id: string,
    payload: {
      status: ShipmentStatus;
      location_branch?: string;
      delay_minutes?: number;
      message?: string;
    },
  ) =>
    request<ShipmentDetail>(`/api/shipments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getEvents: (limit = 30) => request<ShipmentEvent[]>(`/api/events?limit=${limit}`),
  getSimulatorStatus: () => request<SimulatorStatus>('/api/simulator/status'),
  startSimulator: () => request<SimulatorStatus>('/api/simulator/start', { method: 'POST' }),
  stopSimulator: () => request<SimulatorStatus>('/api/simulator/stop', { method: 'POST' }),
  tickSimulator: () =>
    request<{ updated: boolean; simulator: SimulatorStatus }>('/api/simulator/tick', {
      method: 'POST',
    }),
<<<<<<< HEAD
  getInventorySnapshot: () => request<InventorySnapshot>('/api/inventory'),
  getInventoryEvents: (limit = 30) => request<InventoryEvent[]>(`/api/inventory/events?limit=${limit}`),
  dispatchRecommendation: (recId: string, payload?: DispatchRecommendationPayload) =>
    request<{
      recommendation: RestockRecommendation;
      shipment_detail: ShipmentDetail;
      inventory: InventorySnapshot;
    }>(`/api/inventory/recommendations/${recId}/dispatch`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),
  dismissRecommendation: (recId: string) =>
    request<RestockRecommendation>(`/api/inventory/recommendations/${recId}/dismiss`, {
      method: 'POST',
    }),
  recordConsumption: (payload: ConsumeInventoryPayload) =>
    request<{
      event: InventoryEvent;
      prediction: InventoryPrediction | null;
      inventory: InventorySnapshot;
    }>('/api/inventory/consume', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateDemandSpike: (payload?: { branch_code?: string; paper_grade?: string; reams_consumed?: number }) =>
    request<{
      event: InventoryEvent;
      prediction: InventoryPrediction | null;
      inventory: InventorySnapshot;
    }>('/api/inventory/simulate-spike', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),
  adjustInventory: (payload: AdjustInventoryPayload) =>
    request<{
      event: InventoryEvent;
      inventory: InventorySnapshot;
    }>('/api/inventory/adjust', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  sendTelemetryPing: (payload: {
    tracking_code: string;
    status?: ShipmentStatus;
    location_branch?: string;
    progress_pct?: number;
    delay_minutes?: number;
    message?: string;
  }) =>
    request<ShipmentDetail>('/api/telemetry', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
=======
  getInventory: () => request<InventoryForecast[]>('/api/inventory'),
  getInventoryRecommendations: () =>
    request<RestockRecommendation[]>('/api/inventory/recommendations'),
  restockInventory: (payload: RestockPayload) =>
    request<ShipmentDetail>('/api/inventory/restock', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateDemand: (payload?: SimulateDemandPayload) =>
    request<SimulateDemandResponse>('/api/inventory/simulate-demand', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }),
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
};
