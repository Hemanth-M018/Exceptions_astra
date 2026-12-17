import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { InventoryPrediction } from '../types';

gsap.registerPlugin(useGSAP);

interface InventoryForecastChartProps {
  prediction: InventoryPrediction;
}

export function InventoryForecastChart({ prediction }: InventoryForecastChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { forecast_7d, history_14d, reorder_point_reams, predicted_daily_demand } = prediction;

  const skuKey = `${prediction.branch_code}::${prediction.paper_grade}`;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const line = containerRef.current?.querySelector<SVGPathElement>('.dm-anim-line');
        if (line) {
          const len = line.getTotalLength();
          gsap.fromTo(
            line,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              duration: 0.75,
              ease: 'power3.out',
              clearProps: 'strokeDasharray,strokeDashoffset',
            },
          );
        }

        gsap.from('.dm-anim-band', {
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'opacity',
        });

        gsap.from('.dm-anim-dot', {
          scale: 0,
          opacity: 0,
          duration: 0.38,
          stagger: 0.045,
          transformOrigin: 'center center',
          ease: 'back.out(1.8)',
          clearProps: 'transform,opacity',
        });

        gsap.from('.dm-svg-bar', {
          scaleY: 0,
          opacity: 0.4,
          duration: 0.5,
          stagger: 0.028,
          transformOrigin: 'bottom center',
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: containerRef, dependencies: [skuKey] },
  );

  const w = 560;
  const h = 192;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const allVals = [
    reorder_point_reams * 1.15,
    ...forecast_7d.flatMap((p) => [p.upper_bound, p.projected_reams, p.baseline_without_restock]),
  ];
  const yMax = Math.max(100, ...allVals);

  const xAt = (idx: number, count: number) =>
    padL + (count <= 1 ? 0 : (idx / (count - 1)) * plotW);
  const yAt = (val: number) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

  const projPath = forecast_7d
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${xAt(i, forecast_7d.length).toFixed(1)} ${yAt(p.projected_reams).toFixed(1)}`,
    )
    .join(' ');

  const basePath = forecast_7d
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${xAt(i, forecast_7d.length).toFixed(1)} ${yAt(p.baseline_without_restock).toFixed(1)}`,
    )
    .join(' ');

  const bandPoints = [
    ...forecast_7d.map(
      (p, i) => `${xAt(i, forecast_7d.length).toFixed(1)},${yAt(p.upper_bound).toFixed(1)}`,
    ),
    ...[...forecast_7d]
      .reverse()
      .map((p, idx) => {
        const origIdx = forecast_7d.length - 1 - idx;
        return `${xAt(origIdx, forecast_7d.length).toFixed(1)},${yAt(p.lower_bound).toFixed(1)}`;
      }),
  ].join(' ');

  const ropY = yAt(reorder_point_reams);

  const hw = 560;
  const hh = 112;
  const hPadL = 44;
  const hPadR = 16;
  const hPadT = 14;
  const hPadB = 22;
  const hPlotW = hw - hPadL - hPadR;
  const hPlotH = hh - hPadT - hPadB;
  const histMax = Math.max(
    20,
    predicted_daily_demand * 1.25,
    ...history_14d.map((d) => d.reams_consumed),
  );
  const barStep = history_14d.length > 0 ? hPlotW / history_14d.length : hPlotW;
  const predLineY = hPadT + hPlotH - (predicted_daily_demand / histMax) * hPlotH;

  return (
    <div ref={containerRef} style={{ display: 'grid', gap: '10px' }}>
      <div className="dm-chart-card">
        <div className="dm-chart-head">
          <span className="dm-label">7-Day Stock Burn-Down &amp; 80% Confidence Band</span>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              fontSize: '11px',
              color: 'var(--ink-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 10, height: 2.5, background: '#162235', display: 'inline-block' }} />
              Projected
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span
                style={{
                  width: 10,
                  height: 2,
                  borderTop: '2px dashed #64748b',
                  display: 'inline-block',
                }}
              />
              No-restock
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span
                style={{
                  width: 10,
                  height: 2,
                  borderTop: '2px dashed #be123c',
                  display: 'inline-block',
                }}
              />
              ROP ({reorder_point_reams})
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="7-day inventory burn-down forecast chart"
        >
          {[0, 0.5, 1].map((frac) => {
            const val = Math.round(yMax * frac);
            const y = yAt(val);
            return (
              <g key={frac}>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e7e1d5" strokeWidth={1} />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill="#5d6c80"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {bandPoints && (
            <polygon className="dm-anim-band" points={bandPoints} fill="rgba(29, 78, 216, 0.1)" />
          )}

          <line
            x1={padL}
            x2={w - padR}
            y1={ropY}
            y2={ropY}
            stroke="#be123c"
            strokeWidth={1.3}
            strokeDasharray="4 4"
          />
          <text
            x={w - padR}
            y={Math.max(padT + 10, ropY - 5)}
            textAnchor="end"
            fill="#be123c"
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            ROP {reorder_point_reams}
          </text>

          <path
            d={basePath}
            fill="none"
            stroke="#64748b"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            opacity={0.75}
          />
          <path className="dm-anim-line" d={projPath} fill="none" stroke="#162235" strokeWidth={2.4} />

          {forecast_7d.map((pt, i) => {
            const cx = xAt(i, forecast_7d.length);
            const cy = yAt(pt.projected_reams);
            const hasInbound = pt.inbound_reams > 0;
            const isZero = pt.projected_reams <= 0;
            return (
              <g key={pt.day}>
                <circle
                  className="dm-anim-dot"
                  cx={cx}
                  cy={cy}
                  r={hasInbound ? 4.5 : isZero ? 4 : 3.2}
                  fill={hasInbound ? '#1d4ed8' : isZero ? '#be123c' : '#162235'}
                  stroke="#ffffff"
                  strokeWidth={1.4}
                />
                {hasInbound && (
                  <text
                    x={cx}
                    y={Math.max(padT + 10, cy - 8)}
                    textAnchor="middle"
                    fill="#1d4ed8"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                  >
                    +{pt.inbound_reams}
                  </text>
                )}
                <text
                  x={cx}
                  y={h - 6}
                  textAnchor="middle"
                  fill="#5d6c80"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {pt.day === 0 ? 'Now' : `D+${pt.day}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="dm-chart-card">
        <div className="dm-chart-head">
          <span className="dm-label">14-Day Consumption Velocity &amp; EWMA+OLS Fit</span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--cobalt)',
            }}
          >
            Forecast: {predicted_daily_demand.toFixed(1)} reams/day
          </span>
        </div>

        <svg
          viewBox={`0 0 ${hw} ${hh}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
          role="img"
          aria-label="14-day historical consumption chart"
        >
          <line
            x1={hPadL}
            x2={hw - hPadR}
            y1={predLineY}
            y2={predLineY}
            stroke="#1d4ed8"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <text
            x={hPadL - 6}
            y={predLineY + 3}
            textAnchor="end"
            fill="#1d4ed8"
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            {Math.round(predicted_daily_demand)}
          </text>
          <text
            x={hPadL - 6}
            y={hPadT + hPlotH}
            textAnchor="end"
            fill="#5d6c80"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            0
          </text>

          {history_14d.map((pt, idx) => {
            const barW = Math.max(8, barStep - 6);
            const x = hPadL + idx * barStep + (barStep - barW) / 2;
            const barH = Math.max(2, (pt.reams_consumed / histMax) * hPlotH);
            const y = hPadT + hPlotH - barH;
            const isRecent = idx >= history_14d.length - 3;
            return (
              <g key={pt.date}>
                <rect
                  className="dm-svg-bar"
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={2}
                  fill={isRecent ? '#1d4ed8' : '#cbd5e1'}
                >
                  <title>{`${pt.date}: ${pt.reams_consumed} reams`}</title>
                </rect>
                {(idx === 0 ||
                  idx === history_14d.length - 1 ||
                  idx === Math.floor(history_14d.length / 2)) && (
                  <text
                    x={x + barW / 2}
                    y={hh - 5}
                    textAnchor="middle"
                    fill="#5d6c80"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
