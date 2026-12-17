import { useState, type FormEvent } from 'react';
import { Radio } from 'lucide-react';
import type { Branch, Shipment, ShipmentStatus } from '../types';

interface TelemetrySectionProps {
  shipments: Shipment[];
  branches: Branch[];
  onSendTelemetryPing: (payload: {
    tracking_code: string;
    status?: ShipmentStatus;
    location_branch?: string;
    progress_pct?: number;
    delay_minutes?: number;
    message?: string;
  }) => Promise<void>;
}

export function TelemetrySection({
  shipments,
  branches,
  onSendTelemetryPing,
}: TelemetrySectionProps) {
  const activeShipments = shipments.filter(
    (s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED',
  );
  const [trackingCode, setTrackingCode] = useState(
    activeShipments[0]?.tracking_code ?? shipments[0]?.tracking_code ?? 'DM-2026-0001',
  );
  const [status, setStatus] = useState<ShipmentStatus>('AT_HUB');
  const [branch, setBranch] = useState('ALB');
  const [progress, setProgress] = useState(75);
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [message, setMessage] = useState('GPS webhook ping: arrived regional bay');
  const [sending, setSending] = useState(false);
  const [resultText, setResultText] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setResultText('');
    try {
      await onSendTelemetryPing({
        tracking_code: trackingCode,
        status,
        location_branch: branch,
        progress_pct: Number(progress),
        delay_minutes: Number(delayMinutes),
        message: message.trim() || 'Telemetry webhook ping received',
      });
      setResultText(`Broadcasted ${trackingCode} -> ${status} @ ${branch}`);
    } catch (err) {
      setResultText(err instanceof Error ? err.message : 'Telemetry ping failed');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dm-stack">
      <div className="dm-docs-grid">
        <article className="dm-doc-card">
          <span className="dm-pill dm-pill--cobalt">01 · CP1 Telemetry</span>
          <h3 className="dm-panel-title">Ingest &amp; route shipments</h3>
          <p style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
            Drivers and simulator ticks update <code>POST /api/telemetry</code>; when a shipment
            reaches <code>DELIVERED</code>, destination branch inventory increments automatically.
          </p>
        </article>

        <article className="dm-doc-card">
          <span className="dm-pill dm-pill--navy">02 · CP2 Predictor</span>
          <h3 className="dm-panel-title">Forecast branch shortages</h3>
          <p style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
            EWMA + OLS demand modeling over 14-day history combines with inbound ETAs and branch
            health penalties to score 7-day stockout risk.
          </p>
        </article>

        <article className="dm-doc-card">
          <span className="dm-pill dm-pill--gold">03 · Closed Loop</span>
          <h3 className="dm-panel-title">One-click restock dispatch</h3>
          <p style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
            Approving a recommendation selects an online hub, creates a live CP1 shipment, updates
            source stock, and streams updates over <code>/ws?inventory=1</code>.
          </p>
        </article>
      </div>

      <div className="dm-command-grid">
        <div className="dm-panel">
          <div className="dm-panel-head">
            <div>
              <div className="dm-panel-kicker">Interactive Webhook Tester</div>
              <h3 className="dm-panel-title">Fire Live POST /api/telemetry Ping</h3>
            </div>
            {resultText && <span className="dm-pill dm-pill--emerald">{resultText}</span>}
          </div>
          <div className="dm-panel-body">
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="dm-field">
                  <label htmlFor="tel-track" className="dm-label">
                    Tracking code
                  </label>
                  <select
                    id="tel-track"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    className="dm-select"
                  >
                    {shipments.map((s) => (
                      <option key={s.id} value={s.tracking_code}>
                        {s.tracking_code} ({s.origin_branch}→{s.destination_branch} · {s.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="dm-field">
                  <label htmlFor="tel-status" className="dm-label">
                    New status
                  </label>
                  <select
                    id="tel-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                    className="dm-select"
                  >
                    <option value="IN_TRANSIT">IN_TRANSIT</option>
                    <option value="AT_HUB">AT_HUB</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                    <option value="DELAYED">DELAYED</option>
                    <option value="DELIVERED">DELIVERED</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div className="dm-field">
                  <label htmlFor="tel-branch" className="dm-label">
                    Branch node
                  </label>
                  <select
                    id="tel-branch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="dm-select"
                  >
                    {branches.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} ({b.city})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="dm-field">
                  <label htmlFor="tel-pct" className="dm-label">
                    Progress %
                  </label>
                  <input
                    id="tel-pct"
                    type="number"
                    min={0}
                    max={100}
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="dm-input"
                  />
                </div>
                <div className="dm-field">
                  <label htmlFor="tel-delay" className="dm-label">
                    Delay (min)
                  </label>
                  <input
                    id="tel-delay"
                    type="number"
                    min={0}
                    value={delayMinutes}
                    onChange={(e) => setDelayMinutes(Number(e.target.value))}
                    className="dm-input"
                  />
                </div>
              </div>

              <div className="dm-field">
                <label htmlFor="tel-msg" className="dm-label">
                  Sensor / event message
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="tel-msg"
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="dm-input"
                    style={{ flex: 1 }}
                  />
                  <button type="submit" disabled={sending} className="dm-btn dm-btn--primary">
                    <Radio size={14} />
                    {sending ? 'Sending...' : 'Send Ping'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        <div className="dm-panel">
          <div className="dm-panel-head">
            <div>
              <div className="dm-panel-kicker">API Contract</div>
              <h3 className="dm-panel-title">Live Endpoint Payloads</h3>
            </div>
          </div>
          <div className="dm-panel-body">
            <pre className="dm-code-block">{`// 1. Ingest GPS telemetry (CP1 -> EventBus -> CP2)
POST /api/telemetry
{
  "tracking_code": "${trackingCode}",
  "status": "${status}",
  "location_branch": "${branch}",
  "progress_pct": ${progress},
  "delay_minutes": ${delayMinutes}
}

// 2. Trigger demand spike & shortage forecast (CP2)
POST /api/inventory/simulate-spike

// 3. Approve restock & spawn live CP1 shipment
POST /api/inventory/recommendations/{rec_id}/dispatch`}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
