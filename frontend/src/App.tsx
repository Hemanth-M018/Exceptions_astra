import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type LenisRef, ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import {
  Pause,
  Play,
  Plus,
  StepForward,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { api } from './api';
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
  OverviewMetrics,
  RestockRecommendation,
  Shipment,
  ShipmentDetail,
  ShipmentEvent,
  ShipmentStatus,
  SimulatorStatus,
} from './types';

gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

export default function App() {
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [events, setEvents] = useState<ShipmentEvent[]>([]);
  const [inventory, setInventory] = useState<InventoryForecast[]>([]);
  const [recommendations, setRecommendations] = useState<RestockRecommendation[]>([]);
  const [simulator, setSimulator] = useState<SimulatorStatus>({
    running: false,
    interval_sec: 3.5,
    ticks: 0,
  });

  const [wsConnected, setWsConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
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
        api.getOverview(),
        api.getBranches(),
        api.getShipments(),
        api.getEvents(30),
        api.getSimulatorStatus(),
        api.getInventory(),
        api.getInventoryRecommendations(),
      ]);
      setOverview(ov);
      setBranches(br);
      setShipments(sh);
      setEvents(ev);
      setSimulator(sim);
      setInventory(inv);
      setRecommendations(recs);
      return true;
    } catch (err) {
      console.error('Failed to load initial state:', err);
      return false;
    }
  }, []);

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
      const wsUrl = `${protocol}//${window.location.host}/ws`;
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
            if (Array.isArray(d.inventory)) setInventory(d.inventory);
            if (Array.isArray(d.recommendations)) setRecommendations(d.recommendations);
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
          } else if (parsed.type === 'inventory.updated') {
            if (Array.isArray(parsed.data?.inventory)) {
              setInventory(parsed.data.inventory);
            }
            if (Array.isArray(parsed.data?.recommendations)) {
              setRecommendations(parsed.data.recommendations);
            }
          } else if (parsed.type === 'simulator.status') {
            setSimulator(parsed.data);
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
  }, []);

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
          </div>
        </div>
      </header>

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
                      </label>
                      <input
                        id="ship-search"
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="DM-2026-0001, Scranton, copy paper..."
                        className="sk-input"
                      />
                    </div>
                    <div className="sk-field">
                      <label htmlFor="ship-status-filter" className="sk-label">
                        Filter status
                      </label>
                      <select
                        id="ship-status-filter"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="sk-select"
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

                  <div className="sk-ship-list" role="list" aria-label="Paper shipments" data-lenis-prevent>
                    {filteredShipments.map((ship) => {
                      const badge = STATUS_BADGE[ship.status];
                      const isFlashing = flashTracking === ship.tracking_code;
                      return (
                        <button
                          key={ship.id}
                          type="button"
                          role="listitem"
                          onClick={() => handleSelectShipment(ship)}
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
                            </div>
                          </div>
                          <div>
                            <span className={badge.cls}>{badge.label}</span>
                          </div>
                          <div style={{ display: 'grid', justifyItems: 'end', gap: 'var(--space-1)' }}>
                            <div className="sk-progress-track">
                              <div
                                className={`sk-progress-fill ${
                                  ship.status === 'DELIVERED'
                                    ? 'is-done'
                                    : ship.status === 'DELAYED'
                                      ? 'is-delayed'
                                      : ''
                                }`}
                                style={{ width: `${ship.progress_pct}%` }}
                              />
                            </div>
                            <span
                              className="sk-tabular"
                              style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-secondary)' }}
                            >
                              {ship.progress_pct}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                    {filteredShipments.length === 0 && (
                      <div style={{ padding: 'var(--space-6)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                        No shipments match your filter.
                      </div>
                    )}
                  </div>
                </div>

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

      {showCreateModal && (
        <CreateShipmentModal
          branches={branches}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateShipment}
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
    </ReactLenis>
  );
}
