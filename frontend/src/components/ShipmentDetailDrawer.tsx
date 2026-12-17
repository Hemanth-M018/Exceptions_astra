import { useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, X } from 'lucide-react';
import type { Branch, ShipmentDetail, ShipmentStatus } from '../types';
import { formatTimeAgo, PRIORITY_BADGE, STATUS_BADGE } from './statusStyles';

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
          x: 40,
          opacity: 0,
          duration: 0.45,
          ease: 'expo.out',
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
      className="ls-backdrop ls-backdrop--drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-tracking-h"
    >
      <div ref={drawerRef} className="ls-drawer">
        <div className="ls-drawer-head">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <h3 id="drawer-tracking-h" className="ls-h3" style={{ fontFamily: 'var(--font-mono)' }}>
                {shipment.tracking_code}
              </h3>
              <span className={badge.cls}>{badge.label}</span>
              <span className={prio.cls}>{prio.label}</span>
            </div>
            <p style={{ marginTop: '6px', fontSize: '14px', color: 'var(--color-grey)' }}>
              {shipment.paper_grade} · {shipment.quantity_reams} reams ({shipment.weight_kg} kg)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shipment detail"
            className="ls-btn ls-btn--ghost ls-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        <div className="ls-drawer-body" data-lenis-prevent>
          <div
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              background: 'var(--surface-1)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                <span>{shipment.origin_branch}</span>
                <ArrowRight size={14} color="#FF98A2" />
                <span style={{ color: 'var(--color-pink)' }}>@{shipment.current_branch}</span>
                <ArrowRight size={14} color="#FF98A2" />
                <span>{shipment.destination_branch}</span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>{shipment.progress_pct}%</span>
            </div>

            <div className="ls-progress-track" style={{ width: '100%' }}>
              <div
                className={`ls-progress-fill ${shipment.status === 'DELIVERED' ? 'is-done' : ''}`}
                style={{ width: `${shipment.progress_pct}%` }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '12px',
                fontSize: '14px',
                color: 'var(--color-grey)',
              }}
            >
              <span>Unit: {shipment.carrier_unit}</span>
              <span>
                {shipment.delay_minutes > 0 ? `+${shipment.delay_minutes}m delay` : 'On schedule'}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              border: '1px solid var(--border-pink)',
              borderRadius: 'var(--radius-lg)',
              padding: '16px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <span className="ls-label">Push real-time status update</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
              <select
                aria-label="Shipment status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                className="ls-select"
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
                className="ls-select"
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
                className="ls-input"
              />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                aria-label="Update message"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Event note..."
                className="ls-input"
                style={{ flex: 1 }}
              />
              <button type="submit" disabled={saving} className="ls-btn ls-btn--primary">
                {saving ? 'Sending...' : 'Broadcast update'}
              </button>
            </div>
          </form>

          <div>
            <span className="ls-label" style={{ display: 'block', marginBottom: '12px' }}>
              Audit timeline ({events.length})
            </span>
            <div style={{ display: 'grid', gap: '8px' }}>
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className={`ls-feed-item ${ev.new_status === 'DELAYED' ? 'is-alert' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                      {ev.new_status} @ {ev.location_branch}
                    </strong>
                    <span style={{ fontSize: '11px', color: 'var(--color-grey)' }}>
                      {ev.source} · {formatTimeAgo(ev.timestamp)}
                    </span>
                  </div>
                  <p style={{ marginTop: '4px', fontSize: '14px', color: 'var(--color-grey)' }}>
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
