import type { BranchStatus, Priority, ShipmentStatus } from '../types';

export const STATUS_BADGE: Record<ShipmentStatus, { label: string; cls: string }> = {
  ORDERED: { label: 'Ordered', cls: 'ls-pill' },
  PACKED: { label: 'Packed', cls: 'ls-pill' },
  IN_TRANSIT: { label: 'In transit', cls: 'ls-pill ls-pill--white' },
  AT_HUB: { label: 'At hub', cls: 'ls-pill ls-pill--white' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', cls: 'ls-pill ls-pill--pink' },
  DELAYED: { label: 'Delayed', cls: 'ls-pill ls-pill--solid-pink' },
  DELIVERED: { label: 'Delivered', cls: 'ls-pill ls-pill--pink' },
  CANCELLED: { label: 'Cancelled', cls: 'ls-pill' },
};

export const PRIORITY_BADGE: Record<Priority, { label: string; cls: string }> = {
  STANDARD: { label: 'Standard', cls: 'ls-pill' },
  EXPRESS: { label: 'Express', cls: 'ls-pill ls-pill--white' },
  URGENT: { label: 'Urgent', cls: 'ls-pill ls-pill--pink' },
};

export const BRANCH_STATUS_STYLE: Record<
  BranchStatus,
  { label: string; color: string; next: BranchStatus }
> = {
  ONLINE: { label: 'Online', color: '#EFEFEF', next: 'DEGRADED' },
  DEGRADED: { label: 'Degraded', color: '#FF98A2', next: 'OFFLINE' },
  OFFLINE: { label: 'Offline', color: '#B0B0B0', next: 'ONLINE' },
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
