import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowDownRight, Pause, Play } from 'lucide-react';
import type { OverviewMetrics, Shipment } from '../types';
import { STATUS_BADGE } from './statusStyles';

gsap.registerPlugin(useGSAP);

interface HeroTriptychProps {
  overview: OverviewMetrics | null;
  shipments: Shipment[];
  onDispatchClick: () => void;
}

export function HeroTriptych({ overview, shipments, onDispatchClick }: HeroTriptychProps) {
  const heroRef = useRef<HTMLElement>(null);
  const [activeSet, setActiveSet] = useState(0);
  const [paused, setPaused] = useState(false);

  const primaryShip = shipments[0];
  const delayedShip = shipments.find((s) => s.status === 'DELAYED') ?? shipments[1];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.from('.ls-hero-stagger', {
          y: 28,
          opacity: 0,
          duration: 0.9,
          stagger: 0.1,
          clearProps: 'transform,opacity',
        }).from(
          '.ls-hero-card',
          {
            y: 22,
            opacity: 0,
            duration: 0.9,
            clearProps: 'transform,opacity',
          },
          '-=0.6',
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
        gsap.from('.ls-hero-swap', {
          y: 8,
          opacity: 0.4,
          duration: 0.55,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: heroRef, dependencies: [activeSet] },
  );

  return (
    <section ref={heroRef} className="ls-hero" aria-labelledby="hero-h">
      <div className="ls-wrap">
        <div className="ls-hero-grid">
          <div>
            <p className="ls-kicker ls-hero-stagger">
              Dunder Mifflin Dispatch · Six Northeast Branches
            </p>
            <h1 id="hero-h" className="ls-h1 ls-hero-stagger">
              Real-Time Paper Logistics
            </h1>
            <p className="ls-lead ls-hero-stagger" style={{ marginTop: '20px' }}>
              Track every pallet from Scranton to Corporate HQ over live WebSockets. Inspect branch
              health, trigger delays, and push telemetry pings in real time.
            </p>
            <div className="ls-hero-actions ls-hero-stagger">
              <a href="#tracker" className="ls-btn ls-btn--primary">
                Open live tracker
                <ArrowDownRight size={16} />
              </a>
              <button
                type="button"
                onClick={onDispatchClick}
                className="ls-btn ls-btn--ghost"
              >
                Dispatch shipment
              </button>
            </div>
          </div>

          <div className="ls-hero-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <span className="ls-pill ls-pill--pink">
                {activeSet === 0 ? 'Live Manifest' : 'Incident Feed'}
              </span>
              <button
                type="button"
                className="ls-btn ls-btn--ghost ls-btn--sm"
                aria-label={paused ? 'Resume live preview' : 'Pause live preview'}
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
                {paused ? 'Resume' : 'Pause'}
              </button>
            </div>

            {activeSet === 0 ? (
              <div className="ls-hero-swap" style={{ display: 'grid', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '19px' }}>
                    {primaryShip?.tracking_code ?? 'DM-2026-0001'}
                  </span>
                  <span className={STATUS_BADGE[primaryShip?.status ?? 'IN_TRANSIT'].cls}>
                    {STATUS_BADGE[primaryShip?.status ?? 'IN_TRANSIT'].label}
                  </span>
                </div>
                <p style={{ color: 'var(--color-grey)', fontSize: '14px' }}>
                  {primaryShip?.paper_grade ?? '20lb Copy Paper (Letter)'}
                </p>
                <div className="ls-hero-row">
                  <span style={{ color: 'var(--color-grey)', fontSize: '14px' }}>Route</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                    {primaryShip
                      ? `${primaryShip.origin_branch} → ${primaryShip.destination_branch} (@${primaryShip.current_branch})`
                      : 'SCR → NYC (@ALB)'}
                  </span>
                </div>
                <div className="ls-hero-row">
                  <span style={{ color: 'var(--color-grey)', fontSize: '14px' }}>Active volume</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-pink)', fontWeight: 700 }}>
                    {(overview?.total_reams ?? 2020).toLocaleString()} reams
                  </span>
                </div>
              </div>
            ) : (
              <div className="ls-hero-swap" style={{ display: 'grid', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '19px' }}>
                    {delayedShip?.tracking_code ?? 'DM-2026-0003'}
                  </span>
                  <span className="ls-pill ls-pill--solid-pink">Delayed</span>
                </div>
                <p style={{ color: 'var(--color-grey)', fontSize: '14px' }}>
                  {delayedShip?.notes ?? 'I-90 bottleneck near Albany interchange'}
                </p>
                <div className="ls-hero-row">
                  <span style={{ color: 'var(--color-grey)', fontSize: '14px' }}>Delay offset</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-pink)', fontWeight: 700 }}>
                    +{delayedShip?.delay_minutes ?? 38}m
                  </span>
                </div>
                <div className="ls-hero-row">
                  <span style={{ color: 'var(--color-grey)', fontSize: '14px' }}>Branches online</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    {overview?.online_branches ?? 6} / {overview?.total_branches ?? 6}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
