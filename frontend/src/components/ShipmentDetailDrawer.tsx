import { useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, X } from 'lucide-react';
import type { Branch, ShipmentDetail, ShipmentStatus } from '../types';
import {
  formatShipmentStatus,
  formatTimeAgo,
  PRIORITY_BADGE,
  STATUS_BADGE,
} from './statusStyles';

gsap.registerPlugin(useGSAP);

interface ShipmentDetailDrawerProps {
  detail: ShipmentDetail;
  branches: Branch[];
  onClose: () => void;
  onUpdateStatus: (
    shipmentId: string,
    payload: {
      status: ShipmentStatus;
      location_branch?: string;
      delay_minutes?: number;
      message?: string;
    },
  ) => Promise<void>;
}

const ALL_STATUSES: ShipmentStatus[] = [
  'ORDERED',
  'PACKED',
  'IN_TRANSIT',
  'AT_HUB',
  'OUT_FOR_DELIVERY',
  'DELAYED',
  'DELIVERED',
  'CANCELLED',
];

export function ShipmentDetailDrawer({
  detail,
  branches,
  onClose,
  onUpdateStatus,
}: ShipmentDetailDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const { shipment, events } = detail;
  const [status, setStatus] = useState<ShipmentStatus>(shipment.status);
  const [locationBranch, setLocationBranch] = useState(shipment.current_branch);
  const [delayMinutes, setDelayMinutes] = useState(shipment.delay_minutes);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(drawerRef.current, {
          x: 36,
          opacity: 0,
          duration: 0.4,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: drawerRef },
  );

  const badge = STATUS_BADGE[shipment.status];
  const prio = PRIORITY_BADGE[shipment.priority];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateStatus(shipment.id, {
        status,
        location_branch: locationBranch,
        delay_minutes: Number(delayMinutes),
        message: message.trim() || undefined,
      });
      setMessage('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="sk-backdrop sk-backdrop--drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-tracking-h"
    >
      <div ref={drawerRef} className="sk-drawer">
        <div className="sk-drawer-head">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
              <h3
                id="drawer-tracking-h"
                className="sk-h3 sk-tabular"
                style={{ color: 'var(--bg-surface)' }}
              >
                {shipment.tracking_code}
              </h3>
              <span className={badge.cls}>{badge.label}</span>
              <span className={prio.cls}>{prio.label}</span>
            </div>
            <p
              style={{
                marginTop: 'var(--space-2)',
                fontSize: 'var(--text-sm)',
                color: 'var(--bg-surface-warm)',
              }}
            >
              {shipment.paper_grade} · {shipment.quantity_reams} reams ({shipment.weight_kg} kg)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shipment detail"
            className="sk-btn sk-btn--ghost-dark sk-btn--sm"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="sk-drawer-body" data-lenis-prevent>
          <div className="sk-drawer-panel">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-3)',
              }}
            >
              <div
                className="sk-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  fontWeight: 600,
                }}
              >
                <span>{shipment.origin_branch}</span>
                <ArrowRight size={14} color="var(--accent-blue)" aria-hidden="true" />
                <span style={{ color: 'var(--accent-blue)' }}>@{shipment.current_branch}</span>
                <ArrowRight size={14} color="var(--accent-blue)" aria-hidden="true" />
                <span>{shipment.destination_branch}</span>
              </div>
              <span className="sk-tabular" style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                {shipment.progress_pct}%
              </span>
            </div>

            <div className="sk-progress-track" style={{ width: '100%' }}>
              <div
                className={`sk-progress-fill ${
                  shipment.status === 'DELIVERED'
                    ? 'is-done'
                    : shipment.status === 'DELAYED'
                      ? 'is-delayed'
                      : ''
                }`}
                style={{ width: `${shipment.progress_pct}%` }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 'var(--space-3)',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>Unit: {shipment.carrier_unit}</span>
              <span
                style={{
                  fontWeight: shipment.delay_minutes > 0 ? 600 : 400,
                  color: shipment.delay_minutes > 0 ? 'var(--accent-crimson)' : 'var(--accent-emerald)',
                }}
              >
                {shipment.delay_minutes > 0 ? `+${shipment.delay_minutes}m delay` : 'On schedule'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="sk-drawer-form">
            <span className="sk-label">Push real-time status update</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              <select
                aria-label="Shipment status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                className="sk-select"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_BADGE[s].label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Current branch"
                value={locationBranch}
                onChange={(e) => setLocationBranch(e.target.value)}
                className="sk-select"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} ({b.city})
                  </option>
                ))}
              </select>
              <input
                aria-label="Delay minutes"
                type="number"
                min={0}
                value={delayMinutes}
                onChange={(e) => setDelayMinutes(Number(e.target.value))}
                className="sk-input"
              />
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input
                aria-label="Update message"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Event note..."
                className="sk-input"
                style={{ flex: 1 }}
              />
              <button type="submit" disabled={saving} className="sk-btn sk-btn--primary">
                {saving ? 'Sending...' : 'Broadcast update'}
              </button>
            </div>
          </form>

          <div>
            <span className="sk-label" style={{ display: 'block', marginBottom: 'var(--space-3)' }}>
              Audit timeline ({events.length})
            </span>
            <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className={`sk-feed-item ${ev.new_status === 'DELAYED' ? 'is-alert' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                    <strong className="sk-tabular" style={{ fontSize: 'var(--text-sm)' }}>
                      {formatShipmentStatus(ev.new_status)} @ {ev.location_branch}
                    </strong>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {ev.source} · {formatTimeAgo(ev.timestamp)}
                    </span>
                  </div>
                  <p style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                    {ev.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
