import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AlertTriangle, ArrowRight, CheckCircle2, Flame, PackagePlus } from 'lucide-react';
import type {
  Branch,
  InventoryForecast,
  InventorySeverity,
  RestockRecommendation,
  ShipmentDetail,
} from '../types';
import { PRIORITY_BADGE } from './statusStyles';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface InventoryPredictorProps {
  inventory: InventoryForecast[];
  recommendations: RestockRecommendation[];
  branches: Branch[];
  onDispatchRestock: (rec: RestockRecommendation) => Promise<ShipmentDetail>;
  onSimulateDemand: (branchCode?: string, paperGrade?: string) => Promise<InventoryForecast>;
}

const SEVERITY_ORDER: Record<InventorySeverity, number> = {
  CRITICAL: 0,
  WARNING: 1,
  HEALTHY: 2,
};

const SEVERITY_PILL: Record<InventorySeverity, { label: string; cls: string }> = {
  CRITICAL: { label: 'Critical', cls: 'ls-pill ls-pill--solid-pink' },
  WARNING: { label: 'Warning', cls: 'ls-pill ls-pill--pink' },
  HEALTHY: { label: 'Healthy', cls: 'ls-pill ls-pill--white' },
};

const RUNWAY_HORIZON_DAYS = 14;

export function InventoryPredictor({
  inventory,
  recommendations,
  branches,
  onDispatchRestock,
  onSimulateDemand,
}: InventoryPredictorProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | InventorySeverity>('ALL');

  const [simulating, setSimulating] = useState(false);
  const [spikeInfo, setSpikeInfo] = useState<string | null>(null);
  const [flashSkuId, setFlashSkuId] = useState<string | null>(null);

  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [dispatchedByRec, setDispatchedByRec] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.ls-inv-entrance', {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      });
    },
    { scope: sectionRef },
  );

  useGSAP(
    () => {
      if (!flashSkuId) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.ls-rec-card', {
          y: 8,
          duration: 0.45,
          stagger: 0.04,
          ease: 'expo.out',
          clearProps: 'transform',
        });
      });
    },
    { scope: sectionRef, dependencies: [flashSkuId] },
  );

  const counts = useMemo(() => {
    let critical = 0;
    let warning = 0;
    let healthy = 0;
    for (const item of inventory) {
      if (item.severity === 'CRITICAL') critical += 1;
      else if (item.severity === 'WARNING') warning += 1;
      else healthy += 1;
    }
    return { critical, warning, healthy };
  }, [inventory]);

  const sortedFilteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...inventory]
      .filter((item) => {
        if (branchFilter !== 'ALL' && item.branch_code !== branchFilter) return false;
        if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
        if (!q) return true;
        return (
          item.branch_code.toLowerCase().includes(q) ||
          item.branch_city.toLowerCase().includes(q) ||
          item.paper_grade.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        if (sevDiff !== 0) return sevDiff;
        return a.days_to_stockout - b.days_to_stockout;
      });
  }, [inventory, search, branchFilter, severityFilter]);

  async function handleSimulateSpike() {
    setActionError(null);
    setSimulating(true);
    try {
      const targetBranch = branchFilter !== 'ALL' ? branchFilter : undefined;
      const updated = await onSimulateDemand(targetBranch);
      setDispatchedByRec({});
      setSpikeInfo(
        `Demand spike: ${updated.branch_code} · ${updated.paper_grade} (${updated.days_to_stockout.toFixed(1)}d runway)`,
      );
      setFlashSkuId(updated.id);
      window.setTimeout(() => {
        setFlashSkuId((cur) => (cur === updated.id ? null : cur));
      }, 1600);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to simulate demand spike');
    } finally {
      setSimulating(false);
    }
  }

  async function handleDispatch(rec: RestockRecommendation) {
    setActionError(null);
    setDispatchingId(rec.id);
    try {
      const detail = await onDispatchRestock(rec);
      setDispatchedByRec((prev) => ({
        ...prev,
        [rec.id]: detail.shipment.tracking_code,
      }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to dispatch restock');
    } finally {
      setDispatchingId(null);
    }
  }

  return (
    <section
      ref={sectionRef}
      className="ls-section"
      id="inventory"
      aria-labelledby="inventory-h"
    >
      <div className="ls-wrap">
        <p className="ls-kicker ls-inv-entrance">Predictive Restocking · Path 04</p>
        <h2 id="inventory-h" className="ls-h2 ls-inv-entrance">
          Inventory Shortage Predictor
        </h2>
        <p className="ls-lead ls-inv-entrance" style={{ marginTop: '12px' }}>
          Forecasts branch paper runway from on-hand stock, daily burn, incoming pallets, and active
          route delays—then dispatches recommended restocks straight onto the Control Tower.
        </p>

        <div className="ls-board ls-inv-entrance">
          <div className="ls-board-bar">
            <div className="ls-board-group">
              <span className="ls-pill ls-pill--solid-pink">
                <AlertTriangle size={12} />
                {counts.critical} Critical
              </span>
              <span className="ls-pill ls-pill--pink">{counts.warning} Warning</span>
              <span className="ls-pill ls-pill--white">{counts.healthy} Healthy</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  color: 'var(--color-grey)',
                }}
              >
                {inventory.length} SKUs · {recommendations.length} restock actions
              </span>
            </div>

            <div className="ls-board-group">
              {spikeInfo && (
                <span className="ls-pill ls-pill--pink" role="status">
                  {spikeInfo}
                </span>
              )}
              <button
                type="button"
                onClick={handleSimulateSpike}
                disabled={simulating}
                className="ls-btn ls-btn--ghost ls-btn--sm"
              >
                <Flame size={14} />
                {simulating ? 'Simulating Spike...' : 'Simulate Demand Spike'}
              </button>
            </div>
          </div>

          {actionError && (
            <div
              style={{
                padding: '10px 16px',
                borderBottom: '1px solid var(--border-pink)',
                background: 'var(--surface-pink)',
                color: 'var(--color-pink)',
                fontSize: '14px',
                fontWeight: 700,
              }}
              role="alert"
            >
              {actionError}
            </div>
          )}

          <div className="ls-board-grid">
            <div className="ls-board-main">
              <div className="ls-inv-filters">
                <div className="ls-field">
                  <label htmlFor="inv-search" className="ls-label">
                    Search branch or paper SKU
                  </label>
                  <input
                    id="inv-search"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="SCR, Scranton, Cardstock, Copy Paper..."
                    className="ls-input"
                  />
                </div>

                <div className="ls-field">
                  <label htmlFor="inv-branch-filter" className="ls-label">
                    Branch
                  </label>
                  <select
                    id="inv-branch-filter"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="ls-select"
                  >
                    <option value="ALL">All branches</option>
                    {branches.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} — {b.city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ls-field">
                  <label htmlFor="inv-severity-filter" className="ls-label">
                    Severity
                  </label>
                  <select
                    id="inv-severity-filter"
                    value={severityFilter}
                    onChange={(e) =>
                      setSeverityFilter(e.target.value as 'ALL' | InventorySeverity)
                    }
                    className="ls-select"
                  >
                    <option value="ALL">All severities</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="WARNING">Warning</option>
                    <option value="HEALTHY">Healthy</option>
                  </select>
                </div>
              </div>

              <div
                className="ls-inv-list"
                role="list"
                aria-label="Branch inventory shortage forecasts"
                data-lenis-prevent
              >
                {sortedFilteredInventory.map((item) => {
                  const sev = SEVERITY_PILL[item.severity];
                  const runwayPct = Math.max(
                    4,
                    Math.min(100, Math.round((item.days_to_stockout / RUNWAY_HORIZON_DAYS) * 100)),
                  );
                  const isFlashing = flashSkuId === item.id;
                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      className={`ls-inv-row ${
                        item.severity === 'CRITICAL' ? 'is-critical' : ''
                      } ${isFlashing ? 'is-flashing' : ''}`}
                    >
                      <div className="ls-truncate">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 700,
                              fontSize: '14px',
                            }}
                          >
                            {item.branch_code}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--color-grey)' }}>
                            {item.branch_city}
                          </span>
                        </div>
                        <div className="ls-truncate" style={{ fontSize: '14px', marginTop: '2px' }}>
                          {item.paper_grade}
                        </div>
                      </div>

                      <div className="ls-inv-row__supply">
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                          <strong>{item.on_hand_reams.toLocaleString()}</strong>{' '}
                          <span style={{ color: 'var(--color-grey)', fontSize: '11px' }}>
                            on hand
                          </span>
                          {item.incoming_reams > 0 && (
                            <span style={{ color: 'var(--color-pink)', fontSize: '11px' }}>
                              {' '}
                              +{item.incoming_reams.toLocaleString()} in
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-grey)', marginTop: '2px' }}>
                          {item.daily_burn_rate}/day burn · ROP {item.reorder_point}
                          {item.delayed_incoming_reams > 0 && (
                            <span style={{ color: 'var(--color-pink)' }}>
                              {' '}
                              · {item.delayed_incoming_reams} delayed
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className="ls-inv-row__runway"
                        style={{ display: 'grid', justifyItems: 'start', gap: '4px' }}
                      >
                        <div className="ls-runway-track" aria-hidden="true">
                          <div
                            className={`ls-runway-fill ${
                              item.severity === 'CRITICAL'
                                ? 'is-critical'
                                : item.severity === 'WARNING'
                                  ? 'is-warning'
                                  : ''
                            }`}
                            style={{ width: `${runwayPct}%` }}
                          />
                        </div>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            color:
                              item.severity === 'HEALTHY'
                                ? 'var(--color-grey)'
                                : 'var(--color-pink)',
                            fontWeight: 700,
                          }}
                        >
                          {item.days_to_stockout.toFixed(1)}d left
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <span className={sev.cls}>{sev.label}</span>
                      </div>
                    </div>
                  );
                })}

                {sortedFilteredInventory.length === 0 && (
                  <div style={{ padding: '24px', color: 'var(--color-grey)', fontSize: '14px' }}>
                    No branch inventory SKUs match your current filters.
                  </div>
                )}
              </div>
            </div>

            <aside className="ls-board-side" aria-label="Actionable restock recommendations">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <span className="ls-label">
                  Restock Recommendations ({recommendations.length})
                </span>
                <span style={{ fontSize: '11px', color: 'var(--color-grey)' }}>
                  Ranked by urgency
                </span>
              </div>

              <div className="ls-rec-list" data-lenis-prevent>
                {recommendations.map((rec) => {
                  const sev = SEVERITY_PILL[rec.severity];
                  const prio = PRIORITY_BADGE[rec.priority];
                  const isDispatching = dispatchingId === rec.id;
                  const trackingCode = dispatchedByRec[rec.id];

                  return (
                    <article
                      key={rec.id}
                      className={`ls-rec-card ${rec.severity === 'CRITICAL' ? 'is-critical' : ''}`}
                    >
                      <div className="ls-rec-meta">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className={sev.cls}>{sev.label}</span>
                          <span className={prio.cls}>{prio.label}</span>
                        </div>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 700,
                            color: 'var(--color-pink)',
                          }}
                        >
                          {rec.confidence_pct}% conf.
                        </span>
                      </div>

                      <div>
                        <div style={{ fontWeight: 700, fontSize: '16px' }}>
                          {rec.branch_code} · {rec.paper_grade}
                        </div>
                        <p
                          style={{
                            fontSize: '14px',
                            color: 'var(--color-grey)',
                            marginTop: '4px',
                          }}
                        >
                          {rec.reason}
                        </p>
                      </div>

                      <div className="ls-rec-route">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <strong>{rec.recommended_origin}</strong>
                          <ArrowRight size={12} aria-hidden="true" />
                          <strong>{rec.branch_code}</strong>
                        </span>
                        <span>
                          <strong>{rec.recommended_reams.toLocaleString()}</strong> reams ·{' '}
                          {rec.days_to_stockout.toFixed(1)}d runway
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '11px', color: 'var(--color-grey)' }}>
                          On hand: {rec.current_on_hand} · Incoming: {rec.incoming_reams}
                        </span>

                        {trackingCode ? (
                          <span className="ls-pill ls-pill--pink">
                            <CheckCircle2 size={12} />
                            Dispatched {trackingCode}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDispatch(rec)}
                            disabled={isDispatching || dispatchingId !== null}
                            className={`ls-btn ls-btn--sm ${
                              rec.severity === 'CRITICAL' ? 'ls-btn--primary' : 'ls-btn--ghost'
                            }`}
                          >
                            <PackagePlus size={14} />
                            {isDispatching ? 'Dispatching...' : 'Dispatch Restock'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}

                {recommendations.length === 0 && (
                  <div className="ls-rec-card">
                    <span className="ls-pill ls-pill--white" style={{ width: 'fit-content' }}>
                      Nominal Supply
                    </span>
                    <p style={{ fontSize: '14px', color: 'var(--color-grey)' }}>
                      All branch SKUs are stocked above their reorder thresholds. Click{' '}
                      <strong style={{ color: 'var(--color-white)' }}>
                        Simulate Demand Spike
                      </strong>{' '}
                      to test live shortage detection.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
