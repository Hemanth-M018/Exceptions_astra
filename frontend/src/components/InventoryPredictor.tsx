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
  CRITICAL: { label: 'Critical', cls: 'sk-pill sk-pill--crimson' },
  WARNING: { label: 'Warning', cls: 'sk-pill sk-pill--gold' },
  HEALTHY: { label: 'Healthy', cls: 'sk-pill sk-pill--mint' },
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
        gsap.from('.sk-inv-entrance', {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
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
        gsap.from('.sk-rec-card', {
          y: 8,
          duration: 0.4,
          stagger: 0.04,
          ease: 'power3.out',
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

  const firstPendingRecId = recommendations.find((r) => !dispatchedByRec[r.id])?.id;

  return (
    <section
      ref={sectionRef}
      className="sk-section"
      id="inventory"
      aria-labelledby="inventory-h"
    >
      <div className="sk-wrap">
        <div className="sk-section-head sk-inv-entrance">
          <span className="sk-index-tag">02</span>
          <div>
            <p className="sk-kicker">Predictive restocking · Path 04</p>
            <h2 id="inventory-h" className="sk-h2">
              Inventory shortage predictor
            </h2>
            <p className="sk-lead" style={{ marginTop: 'var(--space-2)' }}>
              Forecasts branch paper runway from on-hand stock, daily burn, incoming pallets, and active
              route delays—then dispatches recommended restocks straight onto the control tower.
            </p>
          </div>
        </div>

        <div className="sk-board sk-inv-entrance">
          <div className="sk-board-bar">
            <div className="sk-board-group">
              <span className="sk-pill sk-pill--crimson">
                <AlertTriangle size={12} aria-hidden="true" />
                {counts.critical} Critical
              </span>
              <span className="sk-pill sk-pill--gold">{counts.warning} Warning</span>
              <span className="sk-pill sk-pill--mint">{counts.healthy} Healthy</span>
              <span
                className="sk-tabular"
                style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', fontWeight: 600 }}
              >
                {inventory.length} SKUs · {recommendations.length} restock actions
              </span>
            </div>

            <div className="sk-board-group">
              {spikeInfo && (
                <span className="sk-pill sk-pill--crimson-outline" role="status">
                  {spikeInfo}
                </span>
              )}
              <button
                type="button"
                onClick={handleSimulateSpike}
                disabled={simulating}
                className="sk-btn sk-btn--dark sk-btn--sm"
              >
                <Flame size={14} aria-hidden="true" />
                {simulating ? 'Simulating spike...' : 'Simulate demand spike'}
              </button>
            </div>
          </div>

          {actionError && (
            <div className="sk-alert-banner" role="alert">
              {actionError}
            </div>
          )}

          <div className="sk-board-grid">
            <div className="sk-board-main">
              <div className="sk-inv-filters">
                <div className="sk-field">
                  <label htmlFor="inv-search" className="sk-label">
                    Search branch or paper SKU
                  </label>
                  <input
                    id="inv-search"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="SCR, Scranton, Cardstock, Copy paper..."
                    className="sk-input"
                  />
                </div>

                <div className="sk-field">
                  <label htmlFor="inv-branch-filter" className="sk-label">
                    Branch
                  </label>
                  <select
                    id="inv-branch-filter"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="sk-select"
                  >
                    <option value="ALL">All branches</option>
                    {branches.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} — {b.city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sk-field">
                  <label htmlFor="inv-severity-filter" className="sk-label">
                    Severity
                  </label>
                  <select
                    id="inv-severity-filter"
                    value={severityFilter}
                    onChange={(e) =>
                      setSeverityFilter(e.target.value as 'ALL' | InventorySeverity)
                    }
                    className="sk-select"
                  >
                    <option value="ALL">All severities</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="WARNING">Warning</option>
                    <option value="HEALTHY">Healthy</option>
                  </select>
                </div>
              </div>

              <div
                className="sk-inv-list"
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
                      className={`sk-inv-row ${
                        item.severity === 'CRITICAL' ? 'is-critical' : ''
                      } ${isFlashing ? 'is-flashing' : ''}`}
                    >
                      <div className="sk-truncate">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <span
                            className="sk-tabular"
                            style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                          >
                            {item.branch_code}
                          </span>
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                            {item.branch_city}
                          </span>
                        </div>
                        <div
                          className="sk-truncate"
                          style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)' }}
                        >
                          {item.paper_grade}
                        </div>
                      </div>

                      <div className="sk-inv-row__supply">
                        <div className="sk-tabular" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                          <strong>{item.on_hand_reams.toLocaleString()}</strong>{' '}
                          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                            on hand
                          </span>
                          {item.incoming_reams > 0 && (
                            <span style={{ color: 'var(--accent-blue)', fontSize: 'var(--text-xs)', fontWeight: 600 }}>
                              {' '}
                              +{item.incoming_reams.toLocaleString()} in
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>
                          {item.daily_burn_rate}/day burn · ROP {item.reorder_point}
                          {item.delayed_incoming_reams > 0 && (
                            <span style={{ color: 'var(--accent-crimson)', fontWeight: 600 }}>
                              {' '}
                              · {item.delayed_incoming_reams} delayed
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className="sk-inv-row__runway"
                        style={{ display: 'grid', justifyItems: 'start', gap: 'var(--space-1)' }}
                      >
                        <div className="sk-runway-track" aria-hidden="true">
                          <div
                            className={`sk-runway-fill ${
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
                          className="sk-tabular"
                          style={{
                            fontSize: 'var(--text-xs)',
                            color:
                              item.severity === 'CRITICAL'
                                ? 'var(--accent-crimson)'
                                : item.severity === 'WARNING'
                                  ? 'var(--text-primary)'
                                  : 'var(--accent-emerald)',
                            fontWeight: 600,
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
                  <div style={{ padding: 'var(--space-6)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                    No branch inventory SKUs match your current filters.
                  </div>
                )}
              </div>
            </div>

            <aside className="sk-board-side" aria-label="Actionable restock recommendations">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-2)',
                }}
              >
                <span className="sk-label">
                  Restock recommendations ({recommendations.length})
                </span>
                <span className="sk-note-italic" style={{ fontSize: 'var(--text-xs)' }}>
                  Ranked by urgency
                </span>
              </div>

              <div className="sk-rec-list" data-lenis-prevent>
                {recommendations.map((rec) => {
                  const sev = SEVERITY_PILL[rec.severity];
                  const prio = PRIORITY_BADGE[rec.priority];
                  const isDispatching = dispatchingId === rec.id;
                  const trackingCode = dispatchedByRec[rec.id];
                  const isPrimaryAction = rec.id === firstPendingRecId;

                  return (
                    <article
                      key={rec.id}
                      className={`sk-rec-card ${rec.severity === 'CRITICAL' ? 'is-critical' : ''}`}
                    >
                      <div className="sk-rec-meta">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <span className={sev.cls}>{sev.label}</span>
                          <span className={prio.cls}>{prio.label}</span>
                        </div>
                        <span
                          className="sk-tabular"
                          style={{
                            fontSize: 'var(--text-xs)',
                            fontWeight: 600,
                            color: 'var(--accent-blue)',
                          }}
                        >
                          {rec.confidence_pct}% conf.
                        </span>
                      </div>

                      <div>
                        <div
                          style={{
                            fontFamily: 'var(--font-heading)',
                            fontWeight: 600,
                            fontSize: 'var(--text-base)',
                            lineHeight: 1.3,
                            color: 'var(--text-primary)',
                          }}
                        >
                          {rec.branch_code} · {rec.paper_grade}
                        </div>
                        <p
                          style={{
                            fontSize: 'var(--text-sm)',
                            color: 'var(--text-secondary)',
                            marginTop: 'var(--space-1)',
                          }}
                        >
                          {rec.reason}
                        </p>
                      </div>

                      <div className="sk-rec-route">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <strong>{rec.recommended_origin}</strong>
                          <ArrowRight size={12} aria-hidden="true" />
                          <strong>{rec.branch_code}</strong>
                        </span>
                        <span className="sk-tabular">
                          <strong>{rec.recommended_reams.toLocaleString()}</strong> reams ·{' '}
                          {rec.days_to_stockout.toFixed(1)}d runway
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 'var(--space-2)',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                          On hand: {rec.current_on_hand} · Incoming: {rec.incoming_reams}
                        </span>

                        {trackingCode ? (
                          <span className="sk-pill sk-pill--mint">
                            <CheckCircle2 size={12} aria-hidden="true" />
                            Dispatched {trackingCode}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDispatch(rec)}
                            disabled={isDispatching || dispatchingId !== null}
                            className={`sk-btn sk-btn--sm ${
                              isPrimaryAction ? 'sk-btn--primary' : 'sk-btn--ghost'
                            }`}
                          >
                            <PackagePlus size={14} aria-hidden="true" />
                            {isDispatching ? 'Dispatching...' : 'Dispatch restock'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}

                {recommendations.length === 0 && (
                  <div className="sk-rec-card">
                    <span className="sk-pill sk-pill--mint" style={{ width: 'fit-content' }}>
                      Nominal supply
                    </span>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                      All branch SKUs are stocked above their reorder thresholds. Click{' '}
                      <strong>Simulate demand spike</strong> to test live shortage detection.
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
