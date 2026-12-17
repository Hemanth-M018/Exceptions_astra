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
      contrast: false,
    },
    {
      label: 'Paper volume',
      value: overview?.total_reams ?? 2020,
      unit: 'reams',
      contrast: false,
    },
    {
      label: 'Branches online',
      value: overview?.online_branches ?? 6,
      unit: `of ${overview?.total_branches ?? 6}`,
      contrast: true,
    },
    {
      label: 'Completed deliveries',
      value: overview?.delivered ?? 1,
      unit: 'handoffs',
      contrast: false,
    },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.sk-kpi-card, .sk-doc-card', {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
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
      className="sk-section sk-section--inset"
      id="telemetry"
      aria-labelledby="telemetry-h"
    >
      <div className="sk-wrap">
        <div className="sk-section-head">
          <span className="sk-index-tag">03</span>
          <div>
            <p className="sk-kicker">Architecture &amp; telemetry</p>
            <h2 id="telemetry-h" className="sk-h2">
              Built to scale across checkpoints
            </h2>
            <p className="sk-lead" style={{ marginTop: 'var(--space-2)' }}>
              Structured SQLite event logs and an async EventBus let later checkpoints attach anomaly
              models or autonomous dispatch agents without changing the API.
            </p>
          </div>
        </div>

        <div className="sk-kpi-grid">
          {stats.map((st) => (
            <div
              key={st.label}
              className={`sk-kpi-card ${st.contrast ? 'sk-kpi-card--contrast' : ''}`}
            >
              <span className={`sk-label ${st.contrast ? 'sk-label--on-dark' : ''}`}>
                {st.label}
              </span>
              <span className="sk-stat-num">{st.value.toLocaleString()}</span>
              <span
                style={{
                  fontSize: 'var(--text-sm)',
                  color: st.contrast ? 'var(--bg-surface-warm)' : 'var(--text-muted)',
                }}
              >
                {st.unit}
              </span>
            </div>
          ))}
        </div>

        <div className="sk-docs-grid">
          <article className="sk-doc-card">
            <span className="sk-pill sk-pill--blue" style={{ width: 'fit-content' }}>
              01 · Webhook
            </span>
            <h3 className="sk-h3">Ingest telemetry pings</h3>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              External drivers and simulator ticks push location and delay state directly to{' '}
              <code>POST /api/telemetry</code>.
            </p>
          </article>

          <article className="sk-doc-card">
            <span className="sk-pill sk-pill--gold" style={{ width: 'fit-content' }}>
              02 · Storage
            </span>
            <h3 className="sk-h3">Append audit events</h3>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              Every shipment transition writes an immutable record to <code>shipment_events</code>{' '}
              in SQLite WAL mode.
            </p>
          </article>

          <article className="sk-doc-card">
            <span className="sk-pill sk-pill--cyan" style={{ width: 'fit-content' }}>
              03 · Fan-out
            </span>
            <h3 className="sk-h3">Stream and subscribe</h3>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              <code>EventBus.publish()</code> updates <code>WS /ws</code> clients and notifies
              registered subscribers.
            </p>
          </article>
        </div>

        <div style={{ marginTop: 'var(--space-6)' }}>
          <pre className="sk-code-block">{`POST /api/telemetry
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
