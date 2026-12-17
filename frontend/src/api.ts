import type {
  Branch,
  BranchStatus,
  CreateShipmentPayload,
  InventoryForecast,
  OverviewMetrics,
  RestockPayload,
  RestockRecommendation,
  Shipment,
  ShipmentDetail,
  ShipmentEvent,
  ShipmentStatus,
  SimulateDemandPayload,
  SimulateDemandResponse,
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
};
