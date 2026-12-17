import { useMemo, useState } from 'react';
import { Flame, PackageMinus, TrendingDown, TrendingUp } from 'lucide-react';
import type { Branch, InventoryOverview, InventoryPrediction, RiskLevel } from '../types';
import { InventoryForecastChart } from './InventoryForecastChart';
import { BRANCH_STATUS_STYLE, RISK_BADGE } from './statusStyles';

interface InventoryPredictorSectionProps {
  branches: Branch[];
  overview: InventoryOverview | null;
  predictions: InventoryPrediction[];
  onSimulateSpike: () => Promise<void>;
  onOpenConsumeModal: (branchCode?: string, paperGrade?: string) => void;
  onInspectTrackingCode: (trackingOrId: string) => void;
  onJumpToRestock: () => void;
}

export function InventoryPredictorSection({
  branches,
  overview,
  predictions,
  onSimulateSpike,
  onOpenConsumeModal,
  onInspectTrackingCode,
  onJumpToRestock,
}: InventoryPredictorSectionProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [spiking, setSpiking] = useState(false);

  const filteredPredictions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return predictions.filter((p) => {
      if (riskFilter !== 'ALL' && p.risk_level !== (riskFilter as RiskLevel)) return false;
      if (branchFilter !== 'ALL' && p.branch_code !== branchFilter) return false;
      if (!needle) return true;
      return (
        p.branch_code.toLowerCase().includes(needle) ||
        p.branch_name.toLowerCase().includes(needle) ||
        p.paper_grade.toLowerCase().includes(needle)
      );
    });
  }, [predictions, search, riskFilter, branchFilter]);

  const selectedPrediction = useMemo(() => {
    if (selectedKey) {
      const found = predictions.find(
        (p) => `${p.branch_code}::${p.paper_grade}` === selectedKey,
      );
      if (found) return found;
    }
    return filteredPredictions[0] ?? predictions[0] ?? null;
  }, [predictions, filteredPredictions, selectedKey]);

  async function handleSpike() {
    setSpiking(true);
    try {
      await onSimulateSpike();
    } finally {
      setSpiking(false);
    }
  }

  return (
    <div className="dm-panel">
      <div className="dm-panel-head">
        <div className="dm-panel-title-wrap">
          <div>
            <div className="dm-panel-kicker">Checkpoint 2 · EWMA+OLS Demand Forecasting</div>
            <h2 className="dm-panel-title">42-SKU Shortage Risk Matrix &amp; Burn-Down Forecast</h2>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <span className="dm-pill dm-pill--crimson">{overview?.critical_count ?? 0} Critical</span>
          <span className="dm-pill dm-pill--amber">{overview?.high_count ?? 0} High</span>
          <button
            type="button"
            onClick={onJumpToRestock}
            className="dm-btn dm-btn--gold dm-btn--sm"
          >
            View Restock Queue ({overview?.pending_recommendations ?? 0}) →
          </button>
          <button
            type="button"
            onClick={handleSpike}
            disabled={spiking}
            className="dm-btn dm-btn--danger dm-btn--sm"
          >
            <Flame size={14} />
            {spiking ? 'Simulating...' : 'Simulate Demand Spike'}
          </button>
          <button
            type="button"
            onClick={() =>
              onOpenConsumeModal(
                selectedPrediction?.branch_code,
                selectedPrediction?.paper_grade,
              )
            }
            className="dm-btn dm-btn--primary dm-btn--sm"
          >
            <PackageMinus size={14} />
            Log Consumption
          </button>
        </div>
      </div>

      <div className="dm-panel-body">
        <div className="dm-split-even">
          <div className="dm-stack">
            <div className="dm-filter-row">
              <div className="dm-field">
                <label htmlFor="inv-search" className="dm-label">
                  Search SKU / branch
                </label>
                <input
                  id="inv-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="STM, Glossy Brochure, Copy Paper..."
                  className="dm-input"
                />
              </div>
              <div className="dm-field">
                <label htmlFor="inv-risk-filter" className="dm-label">
                  Shortage risk
                </label>
                <select
                  id="inv-risk-filter"
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value)}
                  className="dm-select"
                >
                  <option value="ALL">All risk levels</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High Risk</option>
                  <option value="MEDIUM">Watch</option>
                  <option value="LOW">Healthy</option>
                </select>
              </div>
              <div className="dm-field">
                <label htmlFor="inv-branch-filter" className="dm-label">
                  Branch
                </label>
                <select
                  id="inv-branch-filter"
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="dm-select"
                >
                  <option value="ALL">All branches</option>
                  {branches.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.code} — {b.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="dm-list-box"
              style={{ maxHeight: '560px' }}
              role="list"
              aria-label="Predicted SKU shortage risks"
            >
              {filteredPredictions.map((pred) => {
                const key = `${pred.branch_code}::${pred.paper_grade}`;
                const isSelected =
                  selectedPrediction &&
                  selectedPrediction.branch_code === pred.branch_code &&
                  selectedPrediction.paper_grade === pred.paper_grade;
                const badge = RISK_BADGE[pred.risk_level];
                const brStyle = BRANCH_STATUS_STYLE[pred.branch_status];
                const probPct = Math.round(pred.shortage_probability * 100);
                return (
                  <button
                    key={key}
                    type="button"
                    role="listitem"
                    onClick={() => setSelectedKey(key)}
                    className={`dm-inv-row ${isSelected ? 'is-selected' : ''}`}
                  >
                    <div className="dm-truncate">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          className="dm-dot"
                          style={{ background: brStyle.color }}
                          title={`Branch ${pred.branch_code}: ${brStyle.label}`}
                        />
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '13px' }}>
                          {pred.branch_code}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                          {pred.branch_role}
                        </span>
                      </div>
                      <div className="dm-truncate" style={{ fontSize: '13px', fontWeight: 500, marginTop: '2px' }}>
                        {pred.paper_grade}
                      </div>
                    </div>

                    <div className="dm-inv-row__hide">
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700 }}>
                        {pred.on_hand_reams}{' '}
                        <span style={{ fontSize: '11px', color: 'var(--ink-muted)', fontWeight: 400 }}>
                          / {pred.reorder_point_reams} ROP
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: pred.inbound_reams > 0 ? 'var(--cobalt)' : 'var(--ink-muted)',
                          fontWeight: pred.inbound_reams > 0 ? 600 : 400,
                        }}
                      >
                        {pred.inbound_reams > 0
                          ? `+${pred.inbound_reams} inbound`
                          : 'No inbound freight'}
                      </div>
                    </div>

                    <div className="dm-inv-row__hide">
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', fontWeight: 600 }}>
                        {pred.predicted_daily_demand.toFixed(1)}/d
                      </div>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '11px',
                          color: pred.demand_trend_pct > 5 ? 'var(--crimson)' : 'var(--ink-muted)',
                        }}
                      >
                        {pred.demand_trend_pct >= 0 ? (
                          <TrendingUp size={11} />
                        ) : (
                          <TrendingDown size={11} />
                        )}
                        {pred.demand_trend_pct >= 0 ? '+' : ''}
                        {pred.demand_trend_pct.toFixed(1)}%
                      </div>
                    </div>

                    <div>
                      <span className={badge.cls}>{badge.label}</span>
                    </div>

                    <div style={{ display: 'grid', justifyItems: 'end', gap: '1px' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 700,
                          fontSize: '13px',
                          color:
                            pred.risk_level === 'CRITICAL'
                              ? 'var(--crimson)'
                              : pred.risk_level === 'HIGH'
                                ? 'var(--amber)'
                                : 'var(--ink-primary)',
                        }}
                      >
                        {pred.days_until_stockout !== null
                          ? `${pred.days_until_stockout.toFixed(1)}d`
                          : '30d+'}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-muted)' }}>
                        {probPct}% risk
                      </span>
                    </div>
                  </button>
                );
              })}
              {filteredPredictions.length === 0 && (
                <div style={{ padding: '20px', color: 'var(--ink-muted)' }}>
                  No SKU predictions match your filter.
                </div>
              )}
            </div>
          </div>

          {selectedPrediction && (
            <div className="dm-forecast-box">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                    <span className="dm-pill dm-pill--navy">{selectedPrediction.branch_code}</span>
                    <h3 className="dm-panel-title" style={{ fontSize: '15px' }}>
                      {selectedPrediction.paper_grade}
                    </h3>
                    <span className={RISK_BADGE[selectedPrediction.risk_level].cls}>
                      {RISK_BADGE[selectedPrediction.risk_level].label}
                    </span>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                    {selectedPrediction.branch_name} ({selectedPrediction.branch_status}) · Safety
                    stock {selectedPrediction.safety_stock_reams} reams · Lead{' '}
                    {selectedPrediction.effective_lead_time_hours}h
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenConsumeModal(
                      selectedPrediction.branch_code,
                      selectedPrediction.paper_grade,
                    )
                  }
                  className="dm-btn dm-btn--ghost dm-btn--sm"
                >
                  Adjust / Consume SKU
                </button>
              </div>

              <div className="dm-mini-kpis">
                <div className="dm-mini-kpi">
                  <span className="dm-label">Net available</span>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '17px' }}>
                    {selectedPrediction.net_available_reams}
                  </strong>
                </div>
                <div className="dm-mini-kpi">
                  <span className="dm-label">Daily burn</span>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '17px' }}>
                    {selectedPrediction.predicted_daily_demand.toFixed(1)}/d
                  </strong>
                </div>
                <div className="dm-mini-kpi">
                  <span className="dm-label">Stockout ETA</span>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '17px', color: 'var(--crimson)' }}>
                    {selectedPrediction.days_until_stockout !== null
                      ? `${selectedPrediction.days_until_stockout.toFixed(1)} days`
                      : '30+ days'}
                  </strong>
                </div>
                <div className="dm-mini-kpi">
                  <span className="dm-label">Shortage prob</span>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '17px', color: 'var(--cobalt)' }}>
                    {Math.round(selectedPrediction.shortage_probability * 100)}%
                  </strong>
                </div>
              </div>

              <InventoryForecastChart prediction={selectedPrediction} />

              <div style={{ display: 'grid', gap: '8px' }}>
                <span className="dm-label">Risk Drivers &amp; Inbound CP1 Linkages</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {selectedPrediction.risk_factors.map((factor) => (
                    <span key={factor} className="dm-pill">
                      {factor}
                    </span>
                  ))}
                </div>

                {selectedPrediction.inbound_shipments.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
                    {selectedPrediction.inbound_shipments.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onInspectTrackingCode(s.id)}
                        className={`dm-pill ${
                          s.status === 'DELAYED' ? 'dm-pill--solid-crimson' : 'dm-pill--cobalt'
                        }`}
                        style={{ cursor: 'pointer' }}
                      >
                        {s.tracking_code}: {s.origin_branch}→{selectedPrediction.branch_code} (+
                        {s.quantity_reams} · {s.status} · ~{s.eta_hours}h)
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
