import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Activity,
  AlertTriangle,
  MapPin,
  PackageCheck,
  Pause,
  Play,
  Plus,
  Send,
  StepForward,
  TrendingUp,
  Truck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { api } from './api';
import { ConsumeInventoryModal } from './components/ConsumeInventoryModal';
import { CreateShipmentModal } from './components/CreateShipmentModal';
import { InventoryPredictorSection } from './components/InventoryPredictorSection';
import { NetworkMap } from './components/NetworkMap';
import { RestockQueuePanel } from './components/RestockQueuePanel';
import { ShipmentDetailDrawer } from './components/ShipmentDetailDrawer';
import { BRANCH_STATUS_STYLE, formatTimeAgo, PRIORITY_BADGE, STATUS_BADGE } from './components/statusStyles';
import { TelemetrySection } from './components/TelemetrySection';
import type {
  AdjustInventoryPayload,
  Branch,
  BranchStatus,
  ConsumeInventoryPayload,
  CreateShipmentPayload,
  InventoryEvent,
  InventoryOverview,
  InventoryPrediction,
  InventorySnapshot,
  OverviewMetrics,
  RestockRecommendation,
  Shipment,
  ShipmentDetail,
  ShipmentEvent,
  ShipmentStatus,
  SimulatorStatus,
} from './types';

gsap.registerPlugin(useGSAP);

type FeatureTab = 'map' | 'shipments' | 'predictor' | 'restock' | 'telemetry';

export default function App() {
  const [activeTab, setActiveTab] = useState<FeatureTab>('map');
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [events, setEvents] = useState<ShipmentEvent[]>([]);
  const [simulator, setSimulator] = useState<SimulatorStatus>({
    running: false,
    interval_sec: 3.5,
    ticks: 0,
  });

  const [inventoryOverview, setInventoryOverview] = useState<InventoryOverview | null>(null);
  const [predictions, setPredictions] = useState<InventoryPrediction[]>([]);
  const [recommendations, setRecommendations] = useState<RestockRecommendation[]>([]);
  const [inventoryEvents, setInventoryEvents] = useState<InventoryEvent[]>([]);

  const [wsConnected, setWsConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [consumeModalTarget, setConsumeModalTarget] = useState<{
    branchCode?: string;
    paperGrade?: string;
  } | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ShipmentDetail | null>(null);
  const [flashTracking, setFlashTracking] = useState<string | null>(null);
  const [pulseKpi, setPulseKpi] = useState<string | null>(null);

  const kpiRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedDetail?.shipment.id ?? null;

  const prevCountsRef = useRef<{
    active: number;
    online: number;
    critical: number;
    pending: number;
  } | null>(null);

  // Initial staggered entrance for top KPI strip
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.dm-kpi-card', {
          y: 14,
          opacity: 0,
          duration: 0.45,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: kpiRef },
  );

  // Smooth panel stagger whenever switching between feature tabs
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.dm-panel, .dm-doc-card', {
          y: 14,
          opacity: 0,
          duration: 0.4,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: stageRef, dependencies: [activeTab] },
  );

  const triggerKpiPulse = useCallback((key: string) => {
    setPulseKpi(key);
    window.setTimeout(() => setPulseKpi((prev) => (prev === key ? null : prev)), 700);
  }, []);

  const applyInventorySnapshot = useCallback((snap?: InventorySnapshot | null) => {
    if (!snap) return;
    setInventoryOverview(snap.overview);
    setPredictions(snap.predictions);
    setRecommendations(snap.recommendations);
  }, []);

  useEffect(() => {
    if (!overview || !inventoryOverview) return;
    const prev = prevCountsRef.current;
    if (prev) {
      if (prev.active !== overview.active_shipments) triggerKpiPulse('fleet');
      else if (prev.online !== overview.online_branches) triggerKpiPulse('branches');
      else if (prev.critical !== inventoryOverview.critical_count) triggerKpiPulse('alerts');
      else if (prev.pending !== inventoryOverview.pending_recommendations) triggerKpiPulse('restock');
    }
    prevCountsRef.current = {
      active: overview.active_shipments,
      online: overview.online_branches,
      critical: inventoryOverview.critical_count,
      pending: inventoryOverview.pending_recommendations,
    };
  }, [overview, inventoryOverview, triggerKpiPulse]);

  const loadInitial = useCallback(async () => {
    try {
      const [ov, br, sh, ev, sim, invSnap, invEv] = await Promise.all([
        api.getOverview(),
        api.getBranches(),
        api.getShipments(),
        api.getEvents(30),
        api.getSimulatorStatus(),
        api.getInventorySnapshot(),
        api.getInventoryEvents(30),
      ]);
      setOverview(ov);
      setBranches(br);
      setShipments(sh);
      setEvents(ev);
      setSimulator(sim);
      applyInventorySnapshot(invSnap);
      setInventoryEvents(invEv);
      return true;
    } catch (err) {
      console.error('Failed to load initial state:', err);
      return false;
    }
  }, [applyInventorySnapshot]);

  useEffect(() => {
    let retryTimer: number | undefined;
    let active = true;
    const sync = async () => {
      const ok = await loadInitial();
      if (!ok && active) {
        retryTimer = window.setTimeout(sync, 3000);
      }
    };
    void sync();
    return () => {
      active = false;
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [loadInitial]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let closedByCleanup = false;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?inventory=1`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setWsConnected(true);
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 15000);
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data as string);
          if (parsed.type === 'snapshot') {
            const d = parsed.data;
            setOverview(d.overview);
            setBranches(d.branches);
            setShipments(d.shipments);
            setEvents(d.events);
            setSimulator(d.simulator);
            if (d.inventory) applyInventorySnapshot(d.inventory);
            if (d.inventory_events) setInventoryEvents(d.inventory_events);
          } else if (parsed.type === 'shipment.created' || parsed.type === 'shipment.updated') {
            const updated: Shipment = parsed.data.shipment;
            const newEvent: ShipmentEvent = parsed.data.event;
            setOverview(parsed.data.overview);
            setShipments((prev) => {
              const rest = prev.filter((s) => s.id !== updated.id);
              return [updated, ...rest];
            });
            setEvents((prev) =>
              [newEvent, ...prev.filter((e) => e.id !== newEvent.id)].slice(0, 40),
            );
            setFlashTracking(updated.tracking_code);
            window.setTimeout(() => setFlashTracking(null), 1300);

            if (selectedIdRef.current === updated.id) {
              setSelectedDetail((prev) =>
                prev
                  ? {
                      shipment: updated,
                      events: [newEvent, ...prev.events.filter((e) => e.id !== newEvent.id)],
                    }
                  : null,
              );
            }
          } else if (parsed.type === 'branch.updated') {
            const br: Branch = parsed.data.branch;
            setOverview(parsed.data.overview);
            setBranches((prev) => prev.map((b) => (b.code === br.code ? br : b)));
          } else if (parsed.type === 'simulator.status') {
            setSimulator(parsed.data);
          } else if (parsed.type === 'inventory.updated') {
            if (parsed.data.inventory) {
              applyInventorySnapshot(parsed.data.inventory);
            }
            if (parsed.data.event) {
              const invEv: InventoryEvent = parsed.data.event;
              setInventoryEvents((prev) =>
                [invEv, ...prev.filter((e) => e.id !== invEv.id)].slice(0, 40),
              );
            }
          }
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingTimer) window.clearInterval(pingTimer);
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    }

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      ws?.close();
    };
  }, [applyInventorySnapshot]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.tracking_code.toLowerCase().includes(q) ||
        s.paper_grade.toLowerCase().includes(q) ||
        s.origin_branch.toLowerCase().includes(q) ||
        s.destination_branch.toLowerCase().includes(q) ||
        s.carrier_unit.toLowerCase().includes(q)
      );
    });
  }, [shipments, search, statusFilter]);

  const branchRiskSummary = useMemo(() => {
    const counts: Record<string, { critical: number; high: number }> = {};
    for (const p of predictions) {
      if (p.risk_level !== 'CRITICAL' && p.risk_level !== 'HIGH') continue;
      if (!counts[p.branch_code]) counts[p.branch_code] = { critical: 0, high: 0 };
      if (p.risk_level === 'CRITICAL') counts[p.branch_code].critical += 1;
      else counts[p.branch_code].high += 1;
    }
    return counts;
  }, [predictions]);

  async function handleSelectShipment(shipment: Shipment) {
    const detail = await api.getShipmentDetail(shipment.id);
    setSelectedDetail(detail);
  }

  async function handleCreateShipment(payload: CreateShipmentPayload) {
    const detail = await api.createShipment(payload);
    setSelectedDetail(detail);
  }

  async function handleUpdateShipmentStatus(
    shipmentId: string,
    payload: {
      status: ShipmentStatus;
      location_branch?: string;
      delay_minutes?: number;
      message?: string;
    },
  ) {
    const detail = await api.updateShipmentStatus(shipmentId, payload);
    setSelectedDetail(detail);
  }

  async function handleToggleBranch(code: string, nextStatus: BranchStatus) {
    await api.updateBranchStatus(code, nextStatus);
  }

  async function handleToggleSimulator() {
    const next = simulator.running ? await api.stopSimulator() : await api.startSimulator();
    setSimulator(next);
  }

  async function handleStepTick() {
    const res = await api.tickSimulator();
    setSimulator(res.simulator);
  }

  async function handleDispatchRecommendation(recId: string) {
    const res = await api.dispatchRecommendation(recId);
    applyInventorySnapshot(res.inventory);
    setSelectedDetail(res.shipment_detail);
  }

  async function handleDismissRecommendation(recId: string) {
    await api.dismissRecommendation(recId);
    const snap = await api.getInventorySnapshot();
    applyInventorySnapshot(snap);
  }

  async function handleSimulateSpike() {
    const res = await api.simulateDemandSpike();
    applyInventorySnapshot(res.inventory);
  }

  async function handleConsumeInventory(payload: ConsumeInventoryPayload) {
    const res = await api.recordConsumption(payload);
    applyInventorySnapshot(res.inventory);
  }

  async function handleAdjustInventory(payload: AdjustInventoryPayload) {
    const res = await api.adjustInventory(payload);
    applyInventorySnapshot(res.inventory);
  }

  async function handleInspectTrackingCode(trackingOrId: string) {
    const detail = await api.getShipmentDetail(trackingOrId);
    setSelectedDetail(detail);
  }

  async function handleSendTelemetryPing(payload: {
    tracking_code: string;
    status?: ShipmentStatus;
    location_branch?: string;
    progress_pct?: number;
    delay_minutes?: number;
    message?: string;
  }) {
    const detail = await api.sendTelemetryPing(payload);
    setSelectedDetail(detail);
  }

  const totalAlerts =
    (inventoryOverview?.critical_count ?? 0) + (inventoryOverview?.high_count ?? 0);
  const pendingRestocks = inventoryOverview?.pending_recommendations ?? 0;

  return (
    <>
      <header className="dm-header">
        <div className="dm-wrap dm-header-inner">
          <div className="dm-brand">
            <div className="dm-brand-mark" aria-hidden="true">
              OC
            </div>
            <div>
              <div className="dm-brand-title">OmniChain</div>
              <div className="dm-brand-sub">PATH 04 // DISPATCH + INVENTORY PREDICTOR</div>
            </div>
          </div>

          <nav className="dm-tabs" aria-label="Feature tabs">
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`dm-tab ${activeTab === 'map' ? 'is-active' : ''}`}
            >
              <MapPin size={14} />
              Live Map
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shipments')}
              className={`dm-tab ${activeTab === 'shipments' ? 'is-active' : ''}`}
            >
              <Truck size={14} />
              Shipments
              <span className="dm-tab-count">{overview?.active_shipments ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('predictor')}
              className={`dm-tab ${activeTab === 'predictor' ? 'is-active' : ''}`}
            >
              <TrendingUp size={14} />
              Shortage Predictor
              {totalAlerts > 0 && <span className="dm-tab-count">{totalAlerts}</span>}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('restock')}
              className={`dm-tab ${activeTab === 'restock' ? 'is-active' : ''}`}
            >
              <PackageCheck size={14} />
              Restock Engine
              {pendingRestocks > 0 && <span className="dm-tab-count">{pendingRestocks}</span>}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`dm-tab ${activeTab === 'telemetry' ? 'is-active' : ''}`}
            >
              <Activity size={14} />
              Telemetry &amp; API
            </button>
          </nav>

          <div className="dm-header-actions">
            <span className={`dm-pill ${wsConnected ? 'dm-pill--emerald' : 'dm-pill--amber'}`}>
              {wsConnected ? (
                <span className="dm-beacon-wrap" style={{ color: 'var(--emerald)' }}>
                  <span className="dm-beacon-ring" />
                  <span className="dm-dot" style={{ background: 'var(--emerald)' }} />
                </span>
              ) : (
                <WifiOff size={12} />
              )}
              {wsConnected ? <Wifi size={12} /> : null}
              {wsConnected ? 'WS Live' : 'Reconnecting'}
            </span>

            <button
              type="button"
              onClick={handleToggleSimulator}
              className={`dm-btn dm-btn--sm ${
                simulator.running ? 'dm-btn--active' : 'dm-btn--ghost'
              }`}
            >
              {simulator.running ? <Pause size={13} /> : <Play size={13} />}
              {simulator.running ? `Sim (${simulator.ticks})` : 'Start Sim'}
            </button>

            <button type="button" onClick={handleStepTick} className="dm-btn dm-btn--ghost dm-btn--sm">
              <StepForward size={13} />
              Step
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="dm-btn dm-btn--primary dm-btn--sm"
            >
              <Plus size={14} />
              New Shipment
            </button>
          </div>
        </div>
      </header>

      <main className="dm-wrap dm-main">
        {/* Global Live Operational Telemetry Strip (1-click shortcut to each feature tab) */}
        <section ref={kpiRef} className="dm-kpi-strip" aria-label="Operational KPIs">
          <button
            type="button"
            className={`dm-kpi-card ${pulseKpi === 'fleet' ? 'is-updated' : ''}`}
            onClick={() => setActiveTab('shipments')}
          >
            <div className="dm-kpi-label">
              <span>Active Fleet</span>
              <Truck size={14} color="var(--cobalt)" />
            </div>
            <div className="dm-kpi-value">{overview?.active_shipments ?? 0}</div>
            <div className="dm-kpi-sub">
              {overview?.delayed ?? 0} delayed · {(overview?.total_reams ?? 0).toLocaleString()} reams
            </div>
          </button>

          <button
            type="button"
            className={`dm-kpi-card ${pulseKpi === 'branches' ? 'is-updated' : ''}`}
            onClick={() => setActiveTab('map')}
          >
            <div className="dm-kpi-label">
              <span>Network Health</span>
              <MapPin size={14} color="var(--emerald)" />
            </div>
            <div className="dm-kpi-value">
              {overview?.online_branches ?? 6}/{overview?.total_branches ?? 6}
            </div>
            <div className="dm-kpi-sub">
              Avg delay {overview?.avg_delay_minutes ?? 0}m · {overview?.delivered ?? 0} delivered
            </div>
          </button>

          <button
            type="button"
            className={`dm-kpi-card ${pulseKpi === 'alerts' ? 'is-updated' : ''}`}
            onClick={() => setActiveTab('predictor')}
          >
            <div className="dm-kpi-label">
              <span>Shortage Alerts</span>
              <AlertTriangle size={14} color="var(--crimson)" />
            </div>
            <div className="dm-kpi-value" style={{ color: 'var(--crimson)' }}>
              {inventoryOverview?.critical_count ?? 0}
            </div>
            <div className="dm-kpi-sub">
              Critical SKUs · {inventoryOverview?.high_count ?? 0} high risk
            </div>
          </button>

          <button
            type="button"
            className={`dm-kpi-card ${pulseKpi === 'restock' ? 'is-updated' : ''}`}
            onClick={() => setActiveTab('restock')}
          >
            <div className="dm-kpi-label">
              <span>Restock Queue</span>
              <Send size={14} color="var(--amber)" />
            </div>
            <div className="dm-kpi-value">{inventoryOverview?.pending_recommendations ?? 0}</div>
            <div className="dm-kpi-sub">
              {(inventoryOverview?.total_recommended_reams ?? 0).toLocaleString()} reams queued
            </div>
          </button>

          <button
            type="button"
            className="dm-kpi-card"
            onClick={() => setActiveTab('predictor')}
          >
            <div className="dm-kpi-label">
              <span>Avg Supply Cover</span>
              <TrendingUp size={14} color="var(--cobalt)" />
            </div>
            <div className="dm-kpi-value">{inventoryOverview?.avg_days_of_supply ?? 0}d</div>
            <div className="dm-kpi-sub">
              {(inventoryOverview?.total_on_hand_reams ?? 0).toLocaleString()} reams on hand
            </div>
          </button>
        </section>

        {/* Animated Stage for Each Separate Feature Tab */}
        <div ref={stageRef} key={activeTab} className="dm-workspace-stage">
          {/* TAB 1: LIVE MAP & BRANCH HEALTH */}
          {activeTab === 'map' && (
            <div className="dm-split-2">
              <section className="dm-panel" aria-label="Interactive Northeast Highway Map">
                <div className="dm-panel-head">
                  <div>
                    <div className="dm-panel-kicker">Checkpoint 1 · Network Topology</div>
                    <h2 className="dm-panel-title">Northeast Highway &amp; Freight Map</h2>
                  </div>
                  <span className="dm-pill dm-pill--navy">
                    {overview?.in_transit ?? 0} In Transit
                  </span>
                </div>
                <div className="dm-panel-body">
                  <NetworkMap
                    branches={branches}
                    shipments={shipments}
                    predictions={predictions}
                    height={460}
                    onToggleBranch={handleToggleBranch}
                    onSelectShipment={handleSelectShipment}
                  />
                </div>
              </section>

              <section className="dm-panel" aria-label="Branch Health Matrix">
                <div className="dm-panel-head">
                  <div>
                    <div className="dm-panel-kicker">Node Status Controls</div>
                    <h2 className="dm-panel-title">Branch Operational Health</h2>
                  </div>
                  <span className="dm-pill dm-pill--emerald">
                    {overview?.online_branches ?? 6}/{overview?.total_branches ?? 6} Online
                  </span>
                </div>
                <div className="dm-panel-body">
                  <p style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                    Click any branch node to cycle <strong>Online → Degraded → Offline</strong>.
                    Impairing a hub immediately updates transit delays and triggers CP2 restock
                    rerouting.
                  </p>

                  <div className="dm-branch-cards">
                    {branches.map((branch) => {
                      const st = BRANCH_STATUS_STYLE[branch.status];
                      const risks = branchRiskSummary[branch.code];
                      const alertTotal = (risks?.critical ?? 0) + (risks?.high ?? 0);
                      return (
                        <button
                          key={branch.code}
                          type="button"
                          className="dm-branch-detail-card"
                          onClick={() => handleToggleBranch(branch.code, st.next)}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 700,
                                fontSize: '15px',
                              }}
                            >
                              {branch.code}
                            </span>
                            <span className={st.pillCls}>{st.label}</span>
                          </div>
                          <div style={{ fontWeight: 600, fontSize: '13px' }}>{branch.name}</div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '11.5px',
                              color: 'var(--ink-muted)',
                            }}
                          >
                            <span>
                              {branch.city}, {branch.state} · {branch.role}
                            </span>
                            {alertTotal > 0 && (
                              <span className="dm-pill dm-pill--crimson">!{alertTotal} risk</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: SHIPMENT DISPATCH & AUDIT STREAM */}
          {activeTab === 'shipments' && (
            <div className="dm-split-2">
              <section className="dm-panel" aria-label="Live Shipment Manifest">
                <div className="dm-panel-head">
                  <div>
                    <div className="dm-panel-kicker">Checkpoint 1 · Live Fleet Dispatch</div>
                    <h2 className="dm-panel-title">Shipment Manifest ({filteredShipments.length})</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="dm-btn dm-btn--primary dm-btn--sm"
                  >
                    <Plus size={14} />
                    New Shipment
                  </button>
                </div>

                <div className="dm-panel-body">
                  <div className="dm-filter-row dm-filter-row--2">
                    <div className="dm-field">
                      <label htmlFor="ship-search" className="dm-label">
                        Search manifest
                      </label>
                      <input
                        id="ship-search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="DM-2026-0001, Scranton, copy paper..."
                        className="dm-input"
                      />
                    </div>
                    <div className="dm-field">
                      <label htmlFor="ship-status-filter" className="dm-label">
                        Status filter
                      </label>
                      <select
                        id="ship-status-filter"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="dm-select"
                      >
                        <option value="ALL">All statuses</option>
                        <option value="ORDERED">Ordered</option>
                        <option value="PACKED">Packed</option>
                        <option value="IN_TRANSIT">In transit</option>
                        <option value="AT_HUB">At hub</option>
                        <option value="OUT_FOR_DELIVERY">Out for delivery</option>
                        <option value="DELAYED">Delayed</option>
                        <option value="DELIVERED">Delivered</option>
                      </select>
                    </div>
                  </div>

                  <div
                    className="dm-list-box"
                    style={{ maxHeight: '520px' }}
                    role="list"
                    aria-label="Paper shipments"
                  >
                    {filteredShipments.map((ship) => {
                      const badge = STATUS_BADGE[ship.status];
                      const prio = PRIORITY_BADGE[ship.priority];
                      const isFlashing = flashTracking === ship.tracking_code;
                      return (
                        <button
                          key={ship.id}
                          type="button"
                          role="listitem"
                          onClick={() => handleSelectShipment(ship)}
                          className={`dm-ship-row ${isFlashing ? 'is-flashing' : ''}`}
                        >
                          <div className="dm-truncate">
                            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '13px' }}>
                              {ship.tracking_code}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                              {ship.origin_branch} → {ship.destination_branch} @{ship.current_branch}
                            </div>
                          </div>
                          <div className="dm-ship-row__hide dm-truncate">
                            <div className="dm-truncate" style={{ fontSize: '13px', fontWeight: 500 }}>
                              {ship.paper_grade}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                              <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                                {ship.quantity_reams} reams · {ship.carrier_unit}
                              </span>
                              <span className={prio.cls}>{prio.label}</span>
                            </div>
                          </div>
                          <div>
                            <span className={badge.cls}>{badge.label}</span>
                          </div>
                          <div style={{ display: 'grid', justifyItems: 'end', gap: '3px' }}>
                            <div className="dm-progress-track">
                              <div
                                className={`dm-progress-fill ${
                                  ship.status === 'DELIVERED'
                                    ? 'is-done'
                                    : ship.status === 'DELAYED'
                                      ? 'is-delayed'
                                      : ''
                                }`}
                                style={{ width: `${ship.progress_pct}%` }}
                              />
                            </div>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-muted)' }}>
                              {ship.progress_pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                    {filteredShipments.length === 0 && (
                      <div style={{ padding: '20px', color: 'var(--ink-muted)', fontSize: '13px' }}>
                        No shipments match your filter.
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section className="dm-panel" aria-label="Real-Time Shipment Event Stream">
                <div className="dm-panel-head">
                  <div>
                    <div className="dm-panel-kicker">WebSocket Telemetry</div>
                    <h2 className="dm-panel-title">Shipment Event Stream ({events.length})</h2>
                  </div>
                  <span className="dm-pill dm-pill--cobalt">Live Audit</span>
                </div>
                <div className="dm-panel-body">
                  <div className="dm-feed-list" style={{ maxHeight: '580px' }}>
                    {events.map((ev, idx) => (
                      <div
                        key={ev.id}
                        style={{ animationDelay: `${Math.min(idx * 30, 180)}ms` }}
                        className={`dm-feed-item ${ev.new_status === 'DELAYED' ? 'is-alert' : ''}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 700,
                              fontSize: '12.5px',
                              color: ev.new_status === 'DELAYED' ? 'var(--crimson)' : 'var(--cobalt)',
                            }}
                          >
                            {ev.tracking_code}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                            {ev.source} · {formatTimeAgo(ev.timestamp)}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '13px', marginTop: '3px' }}>
                          {ev.previous_status ? `${ev.previous_status} → ` : ''}
                          {ev.new_status}{' '}
                          <span style={{ color: 'var(--ink-muted)', fontWeight: 400 }}>
                            @ {ev.location_branch}
                          </span>
                        </div>
                        <p style={{ marginTop: '3px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                          {ev.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: SHORTAGE PREDICTOR & ANIMATED FORECASTS */}
          {activeTab === 'predictor' && (
            <InventoryPredictorSection
              branches={branches}
              overview={inventoryOverview}
              predictions={predictions}
              onSimulateSpike={handleSimulateSpike}
              onOpenConsumeModal={(branchCode, paperGrade) =>
                setConsumeModalTarget({ branchCode, paperGrade })
              }
              onInspectTrackingCode={handleInspectTrackingCode}
              onJumpToRestock={() => setActiveTab('restock')}
            />
          )}

          {/* TAB 4: RESTOCK ENGINE & INVENTORY AUDIT LEDGER */}
          {activeTab === 'restock' && (
            <RestockQueuePanel
              branches={branches}
              overview={inventoryOverview}
              recommendations={recommendations}
              inventoryEvents={inventoryEvents}
              onDispatchRecommendation={handleDispatchRecommendation}
              onDismissRecommendation={handleDismissRecommendation}
              onSimulateSpike={handleSimulateSpike}
              onOpenConsumeModal={() => setConsumeModalTarget({})}
              onInspectTrackingCode={handleInspectTrackingCode}
            />
          )}

          {/* TAB 5: TELEMETRY WEBHOOK TESTER & ARCHITECTURE */}
          {activeTab === 'telemetry' && (
            <TelemetrySection
              shipments={shipments}
              branches={branches}
              onSendTelemetryPing={handleSendTelemetryPing}
            />
          )}
        </div>

        <footer className="dm-footer">
          <span>
            OmniChain · Path 04 Checkpoints 1 &amp; 2 (Real-Time Dispatch + Inventory Predictor)
          </span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>
            6 Branches · 42 SKUs · SQLite WAL + FastAPI WebSocket
          </span>
        </footer>
      </main>

      {showCreateModal && (
        <CreateShipmentModal
          branches={branches}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateShipment}
        />
      )}

      {consumeModalTarget && (
        <ConsumeInventoryModal
          branches={branches}
          defaultBranch={consumeModalTarget.branchCode}
          defaultGrade={consumeModalTarget.paperGrade}
          onClose={() => setConsumeModalTarget(null)}
          onConsume={handleConsumeInventory}
          onAdjust={handleAdjustInventory}
        />
      )}

      {selectedDetail && (
        <ShipmentDetailDrawer
          key={selectedDetail.shipment.id}
          detail={selectedDetail}
          branches={branches}
          onClose={() => setSelectedDetail(null)}
          onUpdateStatus={handleUpdateShipmentStatus}
        />
      )}
    </>
  );
}
