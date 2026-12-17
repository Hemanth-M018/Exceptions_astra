import type { BranchStatus, Priority, ShipmentStatus } from '../types';

export const STATUS_BADGE: Record<ShipmentStatus, { label: string; cls: string }> = {
  ORDERED: { label: 'Ordered', cls: 'sk-pill sk-pill--warm' },
  PACKED: { label: 'Packed', cls: 'sk-pill sk-pill--inset' },
  IN_TRANSIT: { label: 'In transit', cls: 'sk-pill sk-pill--blue' },
  AT_HUB: { label: 'At hub', cls: 'sk-pill sk-pill--cyan' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', cls: 'sk-pill sk-pill--gold' },
  DELAYED: { label: 'Delayed', cls: 'sk-pill sk-pill--crimson' },
  DELIVERED: { label: 'Delivered', cls: 'sk-pill sk-pill--mint' },
  CANCELLED: { label: 'Cancelled', cls: 'sk-pill sk-pill--warm' },
};

export const PRIORITY_BADGE: Record<Priority, { label: string; cls: string }> = {
  STANDARD: { label: 'Standard', cls: 'sk-pill sk-pill--warm' },
  EXPRESS: { label: 'Express', cls: 'sk-pill sk-pill--gold' },
  URGENT: { label: 'Urgent', cls: 'sk-pill sk-pill--crimson' },
};

export const BRANCH_STATUS_STYLE: Record<
  BranchStatus,
  { label: string; colorVar: string; dotCls: string; next: BranchStatus }
> = {
  ONLINE: {
    label: 'Online',
    colorVar: 'var(--accent-emerald)',
    dotCls: 'is-online',
    next: 'DEGRADED',
  },
  DEGRADED: {
    label: 'Degraded',
    colorVar: 'var(--accent-gold)',
    dotCls: 'is-degraded',
    next: 'OFFLINE',
  },
  OFFLINE: {
    label: 'Offline',
    colorVar: 'var(--accent-crimson)',
    dotCls: 'is-offline',
    next: 'ONLINE',
  },
};

export function formatShipmentStatus(status: string | null | undefined): string {
  if (!status) return '';
  if (status in STATUS_BADGE) {
    return STATUS_BADGE[status as ShipmentStatus].label;
  }
  const lower = status.replace(/_/g, ' ').toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}
