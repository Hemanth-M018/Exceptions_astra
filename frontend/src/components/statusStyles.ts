<<<<<<< HEAD
import type { BranchStatus, Priority, RiskLevel, ShipmentStatus } from '../types';

export const STATUS_BADGE: Record<ShipmentStatus, { label: string; cls: string }> = {
  ORDERED: { label: 'Ordered', cls: 'dm-pill' },
  PACKED: { label: 'Packed', cls: 'dm-pill dm-pill--gold' },
  IN_TRANSIT: { label: 'In transit', cls: 'dm-pill dm-pill--cobalt' },
  AT_HUB: { label: 'At hub', cls: 'dm-pill dm-pill--cobalt' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', cls: 'dm-pill dm-pill--navy' },
  DELAYED: { label: 'Delayed', cls: 'dm-pill dm-pill--solid-crimson' },
  DELIVERED: { label: 'Delivered', cls: 'dm-pill dm-pill--emerald' },
  CANCELLED: { label: 'Cancelled', cls: 'dm-pill' },
};

export const PRIORITY_BADGE: Record<Priority, { label: string; cls: string }> = {
  STANDARD: { label: 'Standard', cls: 'dm-pill' },
  EXPRESS: { label: 'Express', cls: 'dm-pill dm-pill--amber' },
  URGENT: { label: 'Urgent', cls: 'dm-pill dm-pill--crimson' },
};

export const RISK_BADGE: Record<RiskLevel, { label: string; cls: string }> = {
  CRITICAL: { label: 'Critical', cls: 'dm-pill dm-pill--solid-crimson' },
  HIGH: { label: 'High Risk', cls: 'dm-pill dm-pill--amber' },
  MEDIUM: { label: 'Watch', cls: 'dm-pill dm-pill--cobalt' },
  LOW: { label: 'Healthy', cls: 'dm-pill dm-pill--emerald' },
=======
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
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
};

export const BRANCH_STATUS_STYLE: Record<
  BranchStatus,
<<<<<<< HEAD
  { label: string; color: string; pillCls: string; next: BranchStatus }
> = {
  ONLINE: {
    label: 'Online',
    color: '#047857',
    pillCls: 'dm-pill dm-pill--emerald',
=======
  { label: string; colorVar: string; dotCls: string; next: BranchStatus }
> = {
  ONLINE: {
    label: 'Online',
    colorVar: 'var(--accent-emerald)',
    dotCls: 'is-online',
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    next: 'DEGRADED',
  },
  DEGRADED: {
    label: 'Degraded',
<<<<<<< HEAD
    color: '#b45309',
    pillCls: 'dm-pill dm-pill--amber',
=======
    colorVar: 'var(--accent-gold)',
    dotCls: 'is-degraded',
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    next: 'OFFLINE',
  },
  OFFLINE: {
    label: 'Offline',
<<<<<<< HEAD
    color: '#be123c',
    pillCls: 'dm-pill dm-pill--crimson',
=======
    colorVar: 'var(--accent-crimson)',
    dotCls: 'is-offline',
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
    next: 'ONLINE',
  },
};

<<<<<<< HEAD
=======
export function formatShipmentStatus(status: string | null | undefined): string {
  if (!status) return '';
  if (status in STATUS_BADGE) {
    return STATUS_BADGE[status as ShipmentStatus].label;
  }
  const lower = status.replace(/_/g, ' ').toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
export function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}
