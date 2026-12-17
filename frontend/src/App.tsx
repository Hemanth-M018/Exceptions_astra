import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
<<<<<<< HEAD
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
=======
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type LenisRef, ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import {
  Pause,
  Play,
  Plus,
  StepForward,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  Wifi,
  WifiOff,
} from 'lucide-react';
import { api } from './api';
<<<<<<< HEAD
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
=======
import { CreateShipmentModal } from './components/CreateShipmentModal';
import { HeroTriptych } from './components/HeroTriptych';
import { InventoryPredictor } from './components/InventoryPredictor';
import { NetworkMap } from './components/NetworkMap';
import { ShipmentDetailDrawer } from './components/ShipmentDetailDrawer';
import {
  BRANCH_STATUS_STYLE,
  formatShipmentStatus,
  formatTimeAgo,
  STATUS_BADGE,
} from './components/statusStyles';
import { TelemetrySection } from './components/TelemetrySection';
import type {
  Branch,
  BranchStatus,
  CreateShipmentPayload,
  InventoryForecast,
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  OverviewMetrics,
  RestockRecommendation,
  Shipment,
  ShipmentDetail,
  ShipmentEvent,
  ShipmentStatus,
  SimulatorStatus,
} from './types';

<<<<<<< HEAD
gsap.registerPlugin(useGSAP);

type FeatureTab = 'map' | 'shipments' | 'predictor' | 'restock' | 'telemetry';

export default function App() {
  const [activeTab, setActiveTab] = useState<FeatureTab>('map');
=======
gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

export default function App() {
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [events, setEvents] = useState<ShipmentEvent[]>([]);
<<<<<<< HEAD
=======
  const [inventory, setInventory] = useState<InventoryForecast[]>([]);
  const [recommendations, setRecommendations] = useState<RestockRecommendation[]>([]);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  const [simulator, setSimulator] = useState<SimulatorStatus>({
    running: false,
    interval_sec: 3.5,
    ticks: 0,
  });

<<<<<<< HEAD
  const [inventoryOverview, setInventoryOverview] = useState<InventoryOverview | null>(null);
  const [predictions, setPredictions] = useState<InventoryPrediction[]>([]);
  const [recommendations, setRecommendations] = useState<RestockRecommendation[]>([]);
  const [inventoryEvents, setInventoryEvents] = useState<InventoryEvent[]>([]);

=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  const [wsConnected, setWsConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
<<<<<<< HEAD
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
=======
  const [selectedDetail, setSelectedDetail] = useState<ShipmentDetail | null>(null);
  const [flashTracking, setFlashTracking] = useState<string | null>(null);

  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedDetail?.shipment.id ?? null;

  const lenisRef = useRef<LenisRef>(null);

  // Single frame loop driver: GSAP ticker advances Lenis (ms) with lagSmoothing(0)
  useEffect(() => {
    function update(time: number) {
      lenisRef.current?.lenis?.raf(time * 1000);
    }
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  // Stop background smooth scroll while modal or drawer is open
  useEffect(() => {
    const lenis = lenisRef.current?.lenis;
    if (!lenis) return;
    if (showCreateModal || selectedDetail) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [showCreateModal, selectedDetail]);

  const loadInitial = useCallback(async () => {
    try {
      const [ov, br, sh, ev, sim, inv, recs] = await Promise.all([
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        api.getOverview(),
        api.getBranches(),
        api.getShipments(),
        api.getEvents(30),
        api.getSimulatorStatus(),
<<<<<<< HEAD
        api.getInventorySnapshot(),
        api.getInventoryEvents(30),
=======
        api.getInventory(),
        api.getInventoryRecommendations(),
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
      ]);
      setOverview(ov);
      setBranches(br);
      setShipments(sh);
      setEvents(ev);
      setSimulator(sim);
<<<<<<< HEAD
      applyInventorySnapshot(invSnap);
      setInventoryEvents(invEv);
=======
      setInventory(inv);
      setRecommendations(recs);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
      return true;
    } catch (err) {
      console.error('Failed to load initial state:', err);
      return false;
    }
<<<<<<< HEAD
  }, [applyInventorySnapshot]);
=======
  }, []);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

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
<<<<<<< HEAD
      const wsUrl = `${protocol}//${window.location.host}/ws?inventory=1`;
=======
      const wsUrl = `${protocol}//${window.location.host}/ws`;
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
            if (d.inventory) applyInventorySnapshot(d.inventory);
            if (d.inventory_events) setInventoryEvents(d.inventory_events);
=======
            if (Array.isArray(d.inventory)) setInventory(d.inventory);
            if (Array.isArray(d.recommendations)) setRecommendations(d.recommendations);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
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
=======
          } else if (parsed.type === 'inventory.updated') {
            if (Array.isArray(parsed.data?.inventory)) {
              setInventory(parsed.data.inventory);
            }
            if (Array.isArray(parsed.data?.recommendations)) {
              setRecommendations(parsed.data.recommendations);
            }
          } else if (parsed.type === 'simulator.status') {
            setSimulator(parsed.data);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
  }, [applyInventorySnapshot]);
=======
  }, []);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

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

<<<<<<< HEAD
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

=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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

<<<<<<< HEAD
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
=======
  async function handleDispatchRestock(rec: RestockRecommendation): Promise<ShipmentDetail> {
    const detail = await api.restockInventory({
      branch_code: rec.branch_code,
      paper_grade: rec.paper_grade,
      origin_branch: rec.recommended_origin,
      quantity_reams: rec.recommended_reams,
      priority: rec.priority,
    });
    setShipments((prev) => [
      detail.shipment,
      ...prev.filter((s) => s.id !== detail.shipment.id),
    ]);
    setFlashTracking(detail.shipment.tracking_code);
    window.setTimeout(() => setFlashTracking(null), 1800);
    setSelectedDetail(detail);
    const [inv, recs] = await Promise.all([
      api.getInventory(),
      api.getInventoryRecommendations(),
    ]);
    setInventory(inv);
    setRecommendations(recs);
    return detail;
  }

  async function handleSimulateDemand(
    branchCode?: string,
    paperGrade?: string,
  ): Promise<InventoryForecast> {
    const res = await api.simulateDemand({
      branch_code: branchCode,
      paper_grade: paperGrade,
    });
    setInventory((prev) => {
      const exists = prev.some((item) => item.id === res.updated.id);
      if (!exists) return [res.updated, ...prev];
      return prev.map((item) => (item.id === res.updated.id ? res.updated : item));
    });
    setRecommendations(res.recommendations);
    return res.updated;
  }

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{ autoRaf: false, anchors: true, stopInertiaOnNavigate: true }}
    >
      <ScrollTriggerSync />

      <header className="sk-header">
        <div className="sk-wrap sk-nav">
          <a className="sk-brand" href="#top">
            <span className="sk-brand-mark" aria-hidden="true" />
            OmniChain
          </a>

          <nav className="sk-nav-links" aria-label="Main navigation">
            <a className="sk-nav-link" href="#tracker">
              Tracker
            </a>
            <a className="sk-nav-link" href="#inventory">
              Inventory
            </a>
            <a className="sk-nav-link" href="#telemetry">
              Telemetry
            </a>
          </nav>

          <div className="sk-nav-actions">
            <span className={`sk-pill ${wsConnected ? 'sk-pill--mint' : 'sk-pill--crimson-outline'}`}>
              {wsConnected ? (
                <>
                  <span className="sk-pulse-dot" aria-hidden="true" />
                  <Wifi size={12} aria-hidden="true" />
                  Live WS
                </>
              ) : (
                <>
                  <WifiOff size={12} aria-hidden="true" />
                  Offline
                </>
              )}
            </span>
            <a href="#tracker" className="sk-btn sk-btn--primary sk-btn--sm">
              Track shipments
            </a>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
          </div>
        </div>
      </header>

<<<<<<< HEAD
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
=======
      <main id="top">
        <HeroTriptych
          overview={overview}
          shipments={shipments}
          onDispatchClick={() => setShowCreateModal(true)}
        />

        <section className="sk-section sk-section--inset" id="tracker" aria-labelledby="tracker-h">
          <div className="sk-wrap">
            <div className="sk-section-head">
              <span className="sk-index-tag">01</span>
              <div>
                <p className="sk-kicker">Operations control tower</p>
                <h2 id="tracker-h" className="sk-h2">
                  Live dispatch board
                </h2>
              </div>
            </div>

            <div className="sk-board">
              <div className="sk-board-bar">
                <div className="sk-board-group">
                  <span className={`sk-pill ${wsConnected ? 'sk-pill--mint' : 'sk-pill--crimson'}`}>
                    {wsConnected ? <Wifi size={12} aria-hidden="true" /> : <WifiOff size={12} aria-hidden="true" />}
                    {wsConnected ? 'WebSocket connected' : 'Reconnecting'}
                  </span>
                  <span
                    className="sk-tabular"
                    style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', fontWeight: 600 }}
                  >
                    {overview?.active_shipments ?? 0} active · {overview?.delayed ?? 0} delayed ·{' '}
                    {(overview?.total_reams ?? 0).toLocaleString()} reams
                  </span>
                </div>

                <div className="sk-board-group">
                  <button
                    type="button"
                    onClick={handleToggleSimulator}
                    aria-pressed={simulator.running}
                    className={`sk-btn sk-btn--sm ${
                      simulator.running ? 'sk-btn--active' : 'sk-btn--ghost'
                    }`}
                  >
                    {simulator.running ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                    {simulator.running ? `Auto-sim (${simulator.ticks})` : 'Start sim'}
                  </button>
                  <button type="button" onClick={handleStepTick} className="sk-btn sk-btn--ghost sk-btn--sm">
                    <StepForward size={14} aria-hidden="true" />
                    Step event
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="sk-btn sk-btn--primary sk-btn--sm"
                  >
                    <Plus size={14} aria-hidden="true" />
                    New shipment
                  </button>
                </div>
              </div>

              <div className="sk-board-grid">
                <div className="sk-board-main">
                  <NetworkMap
                    branches={branches}
                    shipments={shipments}
                    onToggleBranch={handleToggleBranch}
                    onSelectShipment={handleSelectShipment}
                  />

                  <div className="sk-filter-grid">
                    <div className="sk-field">
                      <label htmlFor="ship-search" className="sk-label">
                        Search shipments
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                      </label>
                      <input
                        id="ship-search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="DM-2026-0001, Scranton, copy paper..."
<<<<<<< HEAD
                        className="dm-input"
                      />
                    </div>
                    <div className="dm-field">
                      <label htmlFor="ship-status-filter" className="dm-label">
                        Status filter
=======
                        className="sk-input"
                      />
                    </div>
                    <div className="sk-field">
                      <label htmlFor="ship-status-filter" className="sk-label">
                        Filter status
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                      </label>
                      <select
                        id="ship-status-filter"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
<<<<<<< HEAD
                        className="dm-select"
=======
                        className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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

<<<<<<< HEAD
                  <div
                    className="dm-list-box"
                    style={{ maxHeight: '520px' }}
                    role="list"
                    aria-label="Paper shipments"
                  >
                    {filteredShipments.map((ship) => {
                      const badge = STATUS_BADGE[ship.status];
                      const prio = PRIORITY_BADGE[ship.priority];
=======
                  <div className="sk-ship-list" role="list" aria-label="Paper shipments" data-lenis-prevent>
                    {filteredShipments.map((ship) => {
                      const badge = STATUS_BADGE[ship.status];
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                      const isFlashing = flashTracking === ship.tracking_code;
                      return (
                        <button
                          key={ship.id}
                          type="button"
                          role="listitem"
                          onClick={() => handleSelectShipment(ship)}
<<<<<<< HEAD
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
=======
                          className={`sk-ship-row ${isFlashing ? 'is-flashing' : ''}`}
                        >
                          <div className="sk-truncate">
                            <div
                              className="sk-tabular"
                              style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                            >
                              {ship.tracking_code}
                            </div>
                            <div
                              className="sk-tabular"
                              style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}
                            >
                              {ship.origin_branch} → {ship.destination_branch} @{ship.current_branch}
                            </div>
                          </div>
                          <div className="sk-ship-row__grade sk-truncate">
                            <div
                              className="sk-truncate"
                              style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)' }}
                            >
                              {ship.paper_grade}
                            </div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {ship.quantity_reams} reams · {ship.carrier_unit}
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                            </div>
                          </div>
                          <div>
                            <span className={badge.cls}>{badge.label}</span>
                          </div>
<<<<<<< HEAD
                          <div style={{ display: 'grid', justifyItems: 'end', gap: '3px' }}>
                            <div className="dm-progress-track">
                              <div
                                className={`dm-progress-fill ${
=======
                          <div style={{ display: 'grid', justifyItems: 'end', gap: 'var(--space-1)' }}>
                            <div className="sk-progress-track">
                              <div
                                className={`sk-progress-fill ${
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                                  ship.status === 'DELIVERED'
                                    ? 'is-done'
                                    : ship.status === 'DELAYED'
                                      ? 'is-delayed'
                                      : ''
                                }`}
                                style={{ width: `${ship.progress_pct}%` }}
                              />
                            </div>
<<<<<<< HEAD
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-muted)' }}>
=======
                            <span
                              className="sk-tabular"
                              style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-secondary)' }}
                            >
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                              {ship.progress_pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                    {filteredShipments.length === 0 && (
<<<<<<< HEAD
                      <div style={{ padding: '20px', color: 'var(--ink-muted)', fontSize: '13px' }}>
=======
                      <div style={{ padding: 'var(--space-6)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                        No shipments match your filter.
                      </div>
                    )}
                  </div>
                </div>
<<<<<<< HEAD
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

=======

                <aside className="sk-board-side" aria-label="Branch health and live event feed">
                  <div>
                    <span className="sk-label" style={{ display: 'block', marginBottom: 'var(--space-3)' }}>
                      Branch operational status
                    </span>
                    <div className="sk-branch-grid">
                      {branches.map((branch) => {
                        const st = BRANCH_STATUS_STYLE[branch.status];
                        return (
                          <button
                            key={branch.code}
                            type="button"
                            className="sk-branch-btn"
                            onClick={() => handleToggleBranch(branch.code, st.next)}
                          >
                            <div className="sk-truncate">
                              <span
                                className="sk-tabular"
                                style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}
                              >
                                {branch.code}
                              </span>{' '}
                              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                                {branch.city}
                              </span>
                            </div>
                            <span
                              className={`sk-branch-status ${
                                branch.status === 'DEGRADED'
                                  ? 'is-degraded'
                                  : branch.status === 'OFFLINE'
                                    ? 'is-offline'
                                    : ''
                              }`}
                            >
                              <span className={`sk-dot ${st.dotCls}`} aria-hidden="true" />
                              {st.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="sk-label" style={{ display: 'block', marginBottom: 'var(--space-3)' }}>
                      Real-time event stream ({events.length})
                    </span>
                    <div className="sk-feed-list" data-lenis-prevent>
                      {events.map((ev) => (
                        <div
                          key={ev.id}
                          className={`sk-feed-item ${ev.new_status === 'DELAYED' ? 'is-alert' : ''}`}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                            <span
                              className="sk-tabular"
                              style={{
                                fontWeight: 600,
                                fontSize: 'var(--text-sm)',
                                color:
                                  ev.new_status === 'DELAYED'
                                    ? 'var(--accent-crimson)'
                                    : 'var(--text-primary)',
                              }}
                            >
                              {ev.tracking_code}
                            </span>
                            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {ev.source} · {formatTimeAgo(ev.timestamp)}
                            </span>
                          </div>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: 'var(--text-sm)',
                              marginTop: 'var(--space-1)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {ev.previous_status ? `${formatShipmentStatus(ev.previous_status)} → ` : ''}
                            {formatShipmentStatus(ev.new_status)}{' '}
                            <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
                              @ {ev.location_branch}
                            </span>
                          </div>
                          <p style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                            {ev.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>

        <InventoryPredictor
          inventory={inventory}
          recommendations={recommendations}
          branches={branches}
          onDispatchRestock={handleDispatchRestock}
          onSimulateDemand={handleSimulateDemand}
        />

        <TelemetrySection overview={overview} />
      </main>

      <footer className="sk-footer-band">
        <div className="sk-wrap sk-footer">
          <span>
            OmniChain · Path 04 Checkpoint 2 · Warm paper, gold &amp; navy dispatch system
          </span>
          <a href="#top" className="sk-footer-link">
            Back to top
          </a>
        </div>
      </footer>

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
      {showCreateModal && (
        <CreateShipmentModal
          branches={branches}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateShipment}
        />
      )}

<<<<<<< HEAD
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

=======
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
      {selectedDetail && (
        <ShipmentDetailDrawer
          key={selectedDetail.shipment.id}
          detail={selectedDetail}
          branches={branches}
          onClose={() => setSelectedDetail(null)}
          onUpdateStatus={handleUpdateShipmentStatus}
        />
      )}
<<<<<<< HEAD
    </>
=======
    </ReactLenis>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  );
}
