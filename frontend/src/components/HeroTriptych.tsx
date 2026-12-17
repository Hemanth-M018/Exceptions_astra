import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowDown, ArrowDownRight, ArrowRight, Pause, Play, RefreshCw } from 'lucide-react';
import type { OverviewMetrics, Shipment } from '../types';
import { STATUS_BADGE } from './statusStyles';

gsap.registerPlugin(useGSAP);

interface HeroTriptychProps {
  overview: OverviewMetrics | null;
  shipments: Shipment[];
  onDispatchClick: () => void;
}

interface DirectoryRow {
  id: string;
  title: string;
  description: string;
  href: string;
}

const DIRECTORY_ROWS: DirectoryRow[] = [
  {
    id: '01',
    title: 'Live dispatch board',
    description: 'Track paper pallets across 6 Northeast depots over live WebSockets.',
    href: '#tracker',
  },
  {
    id: '02',
    title: 'Highway route map',
    description: 'Follow live OSRM road routes and cycle branch health.',
    href: '#tracker',
  },
  {
    id: '03',
    title: 'Inventory predictor',
    description: 'Spot branch SKU shortages before stockouts and dispatch restocks.',
    href: '#inventory',
  },
  {
    id: '04',
    title: 'Telemetry pipeline',
    description: 'Ingest truck webhooks and append SQLite WAL audit events.',
    href: '#telemetry',
  },
];

export function HeroTriptych({ overview, shipments, onDispatchClick }: HeroTriptychProps) {
  const heroRef = useRef<HTMLElement>(null);
  const [activeSet, setActiveSet] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeDir, setActiveDir] = useState<string>('01');

  const primaryShip = shipments[0];
  const delayedShip = shipments.find((s) => s.status === 'DELAYED') ?? shipments[1];
  const previewRows = shipments.slice(0, 3);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.sk-hero-stagger', {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          clearProps: 'transform,opacity',
        }).from(
          '.sk-ops-panel',
          {
            y: 16,
            opacity: 0,
            duration: 0.55,
            clearProps: 'transform,opacity',
          },
          '-=0.35',
        );
      });
    },
    { scope: heroRef },
  );

  useEffect(() => {
    if (paused) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const timer = window.setInterval(() => {
      setActiveSet((prev) => (prev + 1) % 2);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [paused]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.sk-hero-swap', {
          y: 8,
          opacity: 0.4,
          duration: 0.4,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: heroRef, dependencies: [activeSet] },
  );

  function handleCycleFeed() {
    setActiveSet((prev) => (prev + 1) % 2);
  }

  return (
    <section ref={heroRef} className="sk-hero" aria-labelledby="hero-h">
      <div className="sk-wrap">
        <h1 id="hero-h" className="sk-hero-mega sk-hero-stagger">
          <span className="sk-hero-mega-line">Shipments that</span>
          <span className="sk-hero-mega-line">
            move <span className="sk-hero-mega-accent">branches.</span>
          </span>
        </h1>

        <div className="sk-hero-asymmetric">
          {/* Left Column: Dashboard-Style Live Operations Panel */}
          <div className="sk-ops-panel" aria-label="Live telemetry operations panel">
            <div className="sk-ops-head">
              <div className="sk-ops-head-meta">
                <span className="sk-ops-title">
                  <span
                    className={paused ? 'sk-ops-dot-paused' : 'sk-pulse-dot'}
                    aria-hidden="true"
                  />
                  Live telemetry
                </span>
                <span className="sk-pill sk-pill--mint">
                  {overview?.online_branches ?? 6}/{overview?.total_branches ?? 6} branches
                </span>
              </div>

              <div className="sk-ops-head-actions">
                <button
                  type="button"
                  className="sk-btn sk-btn--ghost sk-btn--sm"
                  aria-label={paused ? 'Resume live telemetry cycle' : 'Pause live telemetry cycle'}
                  aria-pressed={paused}
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  className="sk-btn sk-btn--ghost sk-btn--sm"
                  aria-label="Switch between live manifest and incident summary"
                  onClick={handleCycleFeed}
                >
                  <RefreshCw size={12} aria-hidden="true" />
                  Switch
                </button>
              </div>
            </div>

            <div className="sk-ops-body">
              <div className="sk-ops-kpi-row">
                <div className="sk-ops-kpi-cell">
                  <span className="sk-label">Active</span>
                  <span className="sk-ops-kpi-val">{overview?.active_shipments ?? 6}</span>
                </div>
                <div className="sk-ops-kpi-cell">
                  <span className="sk-label">Reams</span>
                  <span className="sk-ops-kpi-val">
                    {(overview?.total_reams ?? 2020).toLocaleString()}
                  </span>
                </div>
                <div className="sk-ops-kpi-cell">
                  <span className="sk-label">Delayed</span>
                  <span
                    className="sk-ops-kpi-val"
                    style={{
                      color:
                        (overview?.delayed ?? 0) > 0
                          ? 'var(--accent-crimson)'
                          : 'var(--accent-emerald)',
                    }}
                  >
                    {overview?.delayed ?? 0}
                  </span>
                </div>
              </div>

              {activeSet === 0 ? (
                <div className="sk-ops-summary sk-hero-swap">
                  <div className="sk-ops-summary-top">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <span className="sk-pill sk-pill--gold">Live manifest</span>
                      <span
                        className="sk-tabular"
                        style={{
                          fontWeight: 600,
                          fontSize: 'var(--text-lg)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {primaryShip?.tracking_code ?? 'DM-2026-0001'}
                      </span>
                    </div>
                    <span className={STATUS_BADGE[primaryShip?.status ?? 'IN_TRANSIT'].cls}>
                      {STATUS_BADGE[primaryShip?.status ?? 'IN_TRANSIT'].label}
                    </span>
                  </div>

                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: 'var(--text-base)',
                      fontWeight: 600,
                    }}
                  >
                    {primaryShip?.paper_grade ?? '20lb Copy Paper (Letter)'}
                  </p>

                  <div className="sk-ops-summary-meta">
                    <span
                      className="sk-tabular"
                      style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                    >
                      {primaryShip
                        ? `${primaryShip.origin_branch} → ${primaryShip.destination_branch} (@${primaryShip.current_branch})`
                        : 'SCR → NYC (@ALB)'}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div className="sk-progress-track">
                        <div
                          className={`sk-progress-fill ${
                            primaryShip?.status === 'DELIVERED'
                              ? 'is-done'
                              : primaryShip?.status === 'DELAYED'
                                ? 'is-delayed'
                                : ''
                          }`}
                          style={{ width: `${primaryShip?.progress_pct ?? 64}%` }}
                        />
                      </div>
                      <span
                        className="sk-tabular"
                        style={{
                          fontSize: 'var(--text-sm)',
                          fontWeight: 600,
                          color: 'var(--accent-blue)',
                        }}
                      >
                        {primaryShip?.progress_pct ?? 64}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="sk-ops-summary is-incident sk-hero-swap">
                  <div className="sk-ops-summary-top">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <span className="sk-pill sk-pill--crimson">Incident summary</span>
                      <span
                        className="sk-tabular"
                        style={{
                          fontWeight: 600,
                          fontSize: 'var(--text-lg)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {delayedShip?.tracking_code ?? 'DM-2026-0003'}
                      </span>
                    </div>
                    <span className="sk-pill sk-pill--crimson-outline">
                      +{delayedShip?.delay_minutes ?? 38}m delay
                    </span>
                  </div>

                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: 'var(--text-sm)',
                      fontWeight: 600,
                    }}
                  >
                    {delayedShip?.notes ?? 'I-90 bottleneck near Albany interchange'}
                  </p>

                  <div className="sk-ops-summary-meta">
                    <span
                      className="sk-tabular"
                      style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                    >
                      {delayedShip?.carrier_unit ?? 'TRK-ALB-04'} · @{delayedShip?.current_branch ?? 'ALB'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div className="sk-progress-track">
                        <div
                          className="sk-progress-fill is-delayed"
                          style={{ width: `${delayedShip?.progress_pct ?? 42}%` }}
                        />
                      </div>
                      <span
                        className="sk-tabular"
                        style={{
                          fontSize: 'var(--text-sm)',
                          fontWeight: 600,
                          color: 'var(--accent-crimson)',
                        }}
                      >
                        {delayedShip?.progress_pct ?? 42}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="sk-ops-preview-wrap">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="sk-label">Recent route dispatches</span>
                  <span className="sk-label">{previewRows.length} shown</span>
                </div>
                <div className="sk-ops-preview-list">
                  {previewRows.length > 0 ? (
                    previewRows.map((ship) => {
                      const badge = STATUS_BADGE[ship.status];
                      return (
                        <div key={ship.id} className="sk-ops-preview-row">
                          <div className="sk-truncate">
                            <span
                              className="sk-tabular"
                              style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}
                            >
                              {ship.tracking_code}
                            </span>{' '}
                            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              · {ship.quantity_reams} reams
                            </span>
                          </div>
                          <span
                            className="sk-tabular sk-ops-preview-route sk-truncate"
                            style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}
                          >
                            {ship.origin_branch} → {ship.destination_branch} ({ship.progress_pct}%)
                          </span>
                          <span className={badge.cls}>{badge.label}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="sk-ops-preview-row">
                      <span className="sk-tabular" style={{ fontWeight: 600 }}>
                        DM-2026-0001
                      </span>
                      <span className="sk-tabular sk-ops-preview-route" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                        SCR → NYC (64%)
                      </span>
                      <span className="sk-pill sk-pill--blue">In transit</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Tag + Intro + CTAs + Interactive 01-04 Directory */}
          <div className="sk-hero-right">
            <div className="sk-hero-stagger" style={{ display: 'grid', gap: 'var(--space-3)' }}>
              <span className="sk-hero-tag">01 · OmniChain control tower</span>
              <p className="sk-hero-intro">
                OmniChain&apos;s 6-branch Northeast paper logistics control tower. Stream live
                WebSocket pallet manifests from Scranton to Corporate HQ, forecast SKU shortages
                before stockouts, and trigger instant restock dispatches.
              </p>
              <div className="sk-hero-actions">
                <a href="#tracker" className="sk-btn sk-btn--primary">
                  Open live tracker
                  <ArrowDownRight size={16} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onDispatchClick}
                  className="sk-btn sk-btn--gold"
                >
                  Dispatch shipment
                </button>
              </div>
            </div>

            <nav className="sk-dir-list sk-hero-stagger" aria-label="Dispatch modules directory">
              {DIRECTORY_ROWS.map((row) => {
                const isActive = activeDir === row.id;
                return (
                  <a
                    key={row.id}
                    href={row.href}
                    className={`sk-dir-row ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                    onMouseEnter={() => setActiveDir(row.id)}
                    onFocus={() => setActiveDir(row.id)}
                    onClick={() => setActiveDir(row.id)}
                  >
                    <span className="sk-dir-index">{row.id}</span>
                    <span className="sk-dir-content">
                      <span className="sk-dir-title">{row.title}</span>
                      {isActive && <span className="sk-dir-desc">{row.description}</span>}
                    </span>
                    <span className="sk-dir-arrow" aria-hidden="true">
                      {isActive ? <ArrowDown size={18} /> : <ArrowRight size={18} />}
                    </span>
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}
