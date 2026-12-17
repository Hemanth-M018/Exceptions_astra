import { useMemo, useState } from 'react';
import { ArrowRight, Flame, PackageMinus, Send, XCircle } from 'lucide-react';
import type {
  Branch,
  InventoryEvent,
  InventoryOverview,
  RestockRecommendation,
} from '../types';
import { formatTimeAgo, PRIORITY_BADGE, RISK_BADGE } from './statusStyles';

interface RestockQueuePanelProps {
  branches: Branch[];
  overview: InventoryOverview | null;
  recommendations: RestockRecommendation[];
  inventoryEvents: InventoryEvent[];
  onDispatchRecommendation: (recId: string) => Promise<void>;
  onDismissRecommendation: (recId: string) => Promise<void>;
  onSimulateSpike: () => Promise<void>;
  onOpenConsumeModal: () => void;
  onInspectTrackingCode: (trackingOrId: string) => void;
}

export function RestockQueuePanel({
  branches,
  overview,
  recommendations,
  inventoryEvents,
  onDispatchRecommendation,
  onDismissRecommendation,
  onSimulateSpike,
  onOpenConsumeModal,
  onInspectTrackingCode,
}: RestockQueuePanelProps) {
  const [recTab, setRecTab] = useState<'PENDING' | 'DISPATCHED'>('PENDING');
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [spiking, setSpiking] = useState(false);

  const scrBranch = branches.find((b) => b.code === 'SCR');
  const pendingRecs = useMemo(
    () => recommendations.filter((r) => r.status === 'PENDING'),
    [recommendations],
  );
  const dispatchedRecs = useMemo(
    () => recommendations.filter((r) => r.status === 'DISPATCHED'),
    [recommendations],
  );
  const displayedRecs = recTab === 'PENDING' ? pendingRecs : dispatchedRecs;

  async function handleDispatch(recId: string) {
    setDispatchingId(recId);
    try {
      await onDispatchRecommendation(recId);
    } finally {
      setDispatchingId(null);
    }
  }

  async function handleSpike() {
    setSpiking(true);
    try {
      await onSimulateSpike();
    } finally {
      setSpiking(false);
    }
  }

  return (
    <div className="dm-split-even">
      <section className="dm-panel" aria-label="Restock Recommendations Queue">
        <div className="dm-panel-head">
          <div>
            <div className="dm-panel-kicker">Checkpoint 2 · Automated Replenishment</div>
            <h2 className="dm-panel-title">Restock Recommendation Engine</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={handleSpike}
              disabled={spiking}
              className="dm-btn dm-btn--danger dm-btn--sm"
            >
              <Flame size={13} />
              {spiking ? 'Simulating...' : 'Simulate Demand Spike'}
            </button>
            <button
              type="button"
              onClick={onOpenConsumeModal}
              className="dm-btn dm-btn--ghost dm-btn--sm"
            >
              <PackageMinus size={13} />
              Log Consumption
            </button>
          </div>
        </div>

        <div className="dm-panel-body">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <span className="dm-pill dm-pill--navy">
                {(overview?.total_recommended_reams ?? 0).toLocaleString()} reams queued
              </span>
              {scrBranch && scrBranch.status !== 'ONLINE' && (
                <span className="dm-pill dm-pill--amber">
                  SCR {scrBranch.status} · Hub Rerouting Active
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={() => setRecTab('PENDING')}
                className={`dm-btn dm-btn--sm ${
                  recTab === 'PENDING' ? 'dm-btn--primary' : 'dm-btn--ghost'
                }`}
              >
                Pending ({pendingRecs.length})
              </button>
              <button
                type="button"
                onClick={() => setRecTab('DISPATCHED')}
                className={`dm-btn dm-btn--sm ${
                  recTab === 'DISPATCHED' ? 'dm-btn--primary' : 'dm-btn--ghost'
                }`}
              >
                Dispatched ({dispatchedRecs.length})
              </button>
            </div>
          </div>

          <div className="dm-feed-list" style={{ maxHeight: '540px' }}>
            {displayedRecs.map((rec, idx) => {
              const risk = RISK_BADGE[rec.risk_level];
              const prio = PRIORITY_BADGE[rec.priority];
              const isBusy = dispatchingId === rec.id;
              return (
                <div
                  key={rec.id}
                  style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                  className={`dm-feed-item ${
                    rec.risk_level === 'CRITICAL' && rec.status === 'PENDING'
                      ? 'is-alert'
                      : rec.status === 'PENDING'
                        ? 'is-highlight'
                        : ''
                  }`}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontSize: '13.5px',
                      }}
                    >
                      <span>{rec.source_branch}</span>
                      <ArrowRight size={13} color="var(--cobalt)" />
                      <span style={{ color: 'var(--cobalt)' }}>{rec.target_branch}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <span className={prio.cls}>{prio.label}</span>
                      <span className={risk.cls}>{risk.label}</span>
                    </div>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: '14px', marginTop: '6px' }}>
                    +{rec.recommended_reams.toLocaleString()} reams · {rec.paper_grade}
                  </div>

                  <p style={{ marginTop: '3px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                    {rec.reason} · Est. arrival ~{rec.estimated_arrival_hours}h ·{' '}
                    {Math.round(rec.shortage_probability * 100)}% risk
                  </p>

                  {rec.status === 'PENDING' ? (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDispatch(rec.id)}
                        className="dm-btn dm-btn--gold dm-btn--sm"
                        style={{ flex: 1 }}
                      >
                        <Send size={13} />
                        {isBusy ? 'Dispatching...' : 'Approve & Dispatch Shipment'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDismissRecommendation(rec.id)}
                        aria-label={`Dismiss ${rec.target_branch} ${rec.paper_grade}`}
                        className="dm-btn dm-btn--ghost dm-btn--sm"
                      >
                        <XCircle size={13} />
                      </button>
                    </div>
                  ) : (
                    rec.dispatched_tracking_code && (
                      <div style={{ marginTop: '10px' }}>
                        <button
                          type="button"
                          onClick={() =>
                            onInspectTrackingCode(
                              rec.dispatched_shipment_id ?? rec.dispatched_tracking_code!,
                            )
                          }
                          className="dm-pill dm-pill--cobalt"
                          style={{ cursor: 'pointer' }}
                        >
                          Inspect {rec.dispatched_tracking_code} in Shipments →
                        </button>
                      </div>
                    )
                  )}
                </div>
              );
            })}

            {displayedRecs.length === 0 && (
              <div style={{ padding: '20px', color: 'var(--ink-muted)', fontSize: '13px' }}>
                {recTab === 'PENDING'
                  ? 'All branch inventory levels are covered. Trigger a Demand Spike to simulate an urgent shortage.'
                  : 'No restock shipments dispatched yet. Approve a pending recommendation on the left.'}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="dm-panel" aria-label="Inventory Ledger Audit Stream">
        <div className="dm-panel-head">
          <div>
            <div className="dm-panel-kicker">EventBus Receipts &amp; Draws</div>
            <h2 className="dm-panel-title">Inventory Ledger Stream ({inventoryEvents.length})</h2>
          </div>
          <span className="dm-pill dm-pill--emerald">Auto-Synced with CP1</span>
        </div>

        <div className="dm-panel-body">
          <div className="dm-feed-list" style={{ maxHeight: '580px' }}>
            {inventoryEvents.map((ev, idx) => (
              <div
                key={ev.id}
                style={{ animationDelay: `${Math.min(idx * 30, 200)}ms` }}
                className={`dm-feed-item ${
                  ev.event_type === 'CONSUMPTION' && ev.source === 'DEMAND_SPIKE'
                    ? 'is-alert'
                    : ev.event_type === 'INVENTORY_RECEIPT'
                      ? 'is-highlight'
                      : ''
                }`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      fontSize: '12.5px',
                      color: ev.delta_reams >= 0 ? 'var(--emerald)' : 'var(--cobalt)',
                    }}
                  >
                    {ev.branch_code} · {ev.event_type}
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                    {ev.source} · {formatTimeAgo(ev.timestamp)}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '3px' }}>
                  {ev.delta_reams >= 0 ? `+${ev.delta_reams}` : ev.delta_reams} reams →{' '}
                  {ev.resulting_reams} on hand
                </div>
                <p style={{ marginTop: '2px', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                  {ev.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
