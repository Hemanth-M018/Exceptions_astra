import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { OverviewMetrics } from '../types';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface TelemetrySectionProps {
  overview: OverviewMetrics | null;
}

export function TelemetrySection({ overview }: TelemetrySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);

  const stats = [
    {
      label: 'Active dispatches',
      value: overview?.active_shipments ?? 6,
      unit: 'shipments',
    },
    {
      label: 'Paper volume',
      value: overview?.total_reams ?? 2020,
      unit: 'reams',
    },
    {
      label: 'Branches online',
      value: overview?.online_branches ?? 6,
      unit: `of ${overview?.total_branches ?? 6}`,
    },
    {
      label: 'Completed deliveries',
      value: overview?.delivered ?? 1,
      unit: 'handoffs',
    },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.ls-kpi-card, .ls-doc-card', {
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="ls-section"
      id="telemetry"
      aria-labelledby="telemetry-h"
    >
      <div className="ls-wrap">
        <p className="ls-kicker">Architecture &amp; Telemetry</p>
        <h2 id="telemetry-h" className="ls-h2">
          Built to scale across checkpoints
        </h2>
        <p className="ls-lead" style={{ marginTop: '12px' }}>
          Structured SQLite event logs and an async EventBus let later checkpoints attach anomaly
          models or autonomous dispatch agents without changing the API.
        </p>

        <div className="ls-kpi-grid">
          {stats.map((st) => (
            <div key={st.label} className="ls-kpi-card">
              <span className="ls-label">{st.label}</span>
              <span className="ls-stat-num">{st.value.toLocaleString()}</span>
              <span style={{ fontSize: '14px', color: 'var(--color-grey)' }}>{st.unit}</span>
            </div>
          ))}
        </div>

        <div className="ls-docs-grid">
          <article className="ls-doc-card">
            <span className="ls-pill ls-pill--pink">01 · Webhook</span>
            <h3 className="ls-h3">Ingest telemetry pings</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-grey)' }}>
              External drivers and simulator ticks push location and delay state directly to{' '}
              <code>POST /api/telemetry</code>.
            </p>
          </article>

          <article className="ls-doc-card">
            <span className="ls-pill ls-pill--white">02 · Storage</span>
            <h3 className="ls-h3">Append audit events</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-grey)' }}>
              Every shipment transition writes an immutable record to <code>shipment_events</code>{' '}
              in SQLite WAL mode.
            </p>
          </article>

          <article className="ls-doc-card">
            <span className="ls-pill ls-pill--pink">03 · Fan-out</span>
            <h3 className="ls-h3">Stream and subscribe</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-grey)' }}>
              <code>EventBus.publish()</code> updates <code>WS /ws</code> clients and notifies
              registered subscribers.
            </p>
          </article>
        </div>

        <div style={{ marginTop: '24px' }}>
          <pre className="ls-code-block">{`POST /api/telemetry
{
  "tracking_code": "DM-2026-0001",
  "status": "AT_HUB",
  "location_branch": "ALB",
  "progress_pct": 72,
  "message": "Pallet scanned at Albany bay 4"
}`}</pre>
        </div>
      </div>
    </section>
  );
}
