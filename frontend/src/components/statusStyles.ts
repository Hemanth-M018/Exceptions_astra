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
};

export const BRANCH_STATUS_STYLE: Record<
  BranchStatus,
  { label: string; color: string; pillCls: string; next: BranchStatus }
> = {
  ONLINE: {
    label: 'Online',
    color: '#047857',
    pillCls: 'dm-pill dm-pill--emerald',
    next: 'DEGRADED',
  },
  DEGRADED: {
    label: 'Degraded',
    color: '#b45309',
    pillCls: 'dm-pill dm-pill--amber',
    next: 'OFFLINE',
  },
  OFFLINE: {
    label: 'Offline',
    color: '#be123c',
    pillCls: 'dm-pill dm-pill--crimson',
    next: 'ONLINE',
  },
};

export function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}
