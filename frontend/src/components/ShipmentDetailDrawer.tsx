<<<<<<< HEAD
import { useState, type FormEvent } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { Branch, ShipmentDetail, ShipmentStatus } from '../types';
import { formatTimeAgo, PRIORITY_BADGE, STATUS_BADGE } from './statusStyles';
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a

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
<<<<<<< HEAD
=======
  const drawerRef = useRef<HTMLDivElement>(null);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  const { shipment, events } = detail;
  const [status, setStatus] = useState<ShipmentStatus>(shipment.status);
  const [locationBranch, setLocationBranch] = useState(shipment.current_branch);
  const [delayMinutes, setDelayMinutes] = useState(shipment.delay_minutes);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

<<<<<<< HEAD
=======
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

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
      className="dm-backdrop dm-backdrop--drawer"
=======
      className="sk-backdrop sk-backdrop--drawer"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-tracking-h"
    >
<<<<<<< HEAD
      <div className="dm-drawer">
        <div className="dm-drawer-head">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <h3 id="drawer-tracking-h" className="dm-panel-title" style={{ fontFamily: 'var(--font-mono)' }}>
=======
      <div ref={drawerRef} className="sk-drawer">
        <div className="sk-drawer-head">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
              <h3
                id="drawer-tracking-h"
                className="sk-h3 sk-tabular"
                style={{ color: 'var(--bg-surface)' }}
              >
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                {shipment.tracking_code}
              </h3>
              <span className={badge.cls}>{badge.label}</span>
              <span className={prio.cls}>{prio.label}</span>
            </div>
<<<<<<< HEAD
            <p style={{ marginTop: '4px', fontSize: '13px', color: 'var(--ink-muted)' }}>
=======
            <p
              style={{
                marginTop: 'var(--space-2)',
                fontSize: 'var(--text-sm)',
                color: 'var(--bg-surface-warm)',
              }}
            >
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              {shipment.paper_grade} · {shipment.quantity_reams} reams ({shipment.weight_kg} kg)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shipment detail"
<<<<<<< HEAD
            className="dm-btn dm-btn--ghost dm-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        <div className="dm-drawer-body">
          <div
            style={{
              border: '1px solid var(--border-soft)',
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              background: 'var(--bg-subtle)',
            }}
          >
=======
            className="sk-btn sk-btn--ghost-dark sk-btn--sm"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="sk-drawer-body" data-lenis-prevent>
          <div className="sk-drawer-panel">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
<<<<<<< HEAD
                marginBottom: '10px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                }}
              >
                <span>{shipment.origin_branch}</span>
                <ArrowRight size={14} color="var(--cobalt)" />
                <span style={{ color: 'var(--cobalt)' }}>@{shipment.current_branch}</span>
                <ArrowRight size={14} color="var(--cobalt)" />
                <span>{shipment.destination_branch}</span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                {shipment.progress_pct}%
              </span>
            </div>

<<<<<<< HEAD
            <div className="dm-progress-track" style={{ width: '100%' }}>
              <div
                className={`dm-progress-fill ${
=======
            <div className="sk-progress-track" style={{ width: '100%' }}>
              <div
                className={`sk-progress-fill ${
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
                marginTop: '10px',
                fontSize: '12px',
                color: 'var(--ink-muted)',
              }}
            >
              <span>Unit: {shipment.carrier_unit}</span>
              <span>
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                {shipment.delay_minutes > 0 ? `+${shipment.delay_minutes}m delay` : 'On schedule'}
              </span>
            </div>
          </div>

<<<<<<< HEAD
          <form
            onSubmit={handleSubmit}
            style={{
              border: '1.5px solid var(--border-ink)',
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              display: 'grid',
              gap: '10px',
              background: 'var(--bg-surface)',
            }}
          >
            <span className="dm-label">Push real-time status update (triggers CP2 EventBus)</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
=======
          <form onSubmit={handleSubmit} className="sk-drawer-form">
            <span className="sk-label">Push real-time status update</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 'var(--space-2)',
              }}
            >
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              <select
                aria-label="Shipment status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
<<<<<<< HEAD
                className="dm-select"
=======
                className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
                className="dm-select"
=======
                className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
                className="dm-input"
              />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
=======
                className="sk-input"
              />
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              <input
                aria-label="Update message"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Event note..."
<<<<<<< HEAD
                className="dm-input"
                style={{ flex: 1 }}
              />
              <button type="submit" disabled={saving} className="dm-btn dm-btn--primary">
                {saving ? 'Sending...' : 'Broadcast'}
=======
                className="sk-input"
                style={{ flex: 1 }}
              />
              <button type="submit" disabled={saving} className="sk-btn sk-btn--primary">
                {saving ? 'Sending...' : 'Broadcast update'}
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              </button>
            </div>
          </form>

          <div>
<<<<<<< HEAD
            <span className="dm-label" style={{ display: 'block', marginBottom: '10px' }}>
              Audit timeline ({events.length})
            </span>
            <div style={{ display: 'grid', gap: '8px' }}>
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className={`dm-feed-item ${ev.new_status === 'DELAYED' ? 'is-alert' : ''}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
                      {ev.new_status} @ {ev.location_branch}
                    </strong>
                    <span style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                      {ev.source} · {formatTimeAgo(ev.timestamp)}
                    </span>
                  </div>
                  <p style={{ marginTop: '4px', fontSize: '13px', color: 'var(--ink-secondary)' }}>
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
