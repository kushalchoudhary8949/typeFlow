import { useState } from 'react';
import type { BucketDistributionPoint, DailySeriesPoint } from '../../utils/adminMetrics';

interface BarLineChartProps {
  title: string;
  subtitle?: string;
  data: DailySeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  emptyMessage?: string;
}

export function AdminSeriesChart({
  title,
  subtitle,
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#e2b714',
  secondaryColor = '#38bdf8',
  emptyMessage = 'No activity recorded in this window yet.',
}: BarLineChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasData = data.some((d) => d.count > 0 || (d.secondaryCount ?? 0) > 0);
  const maxVal = Math.max(
    4,
    ...data.map((d) => d.count + (d.secondaryCount ?? 0))
  );
  const yCeiling = Math.ceil(maxVal / 4) * 4;

  const width = 640;
  const height = 210;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const barSlotW = data.length > 0 ? innerW / data.length : innerW;
  const barW = Math.max(4, Math.min(26, barSlotW * 0.62));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(yCeiling * r));

  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9ea0a6]">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-[#9ea0a6]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs"
              style={{ backgroundColor: primaryColor }}
            />
            <span>{primaryLabel}</span>
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: secondaryColor }}
              />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-[180px] items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
          {emptyMessage}
        </div>
      ) : (
        <div className="relative">
          {hoveredIdx !== null && data[hoveredIdx] && (
            <div className="pointer-events-none mb-2 flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-[11px] text-slate-700 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5]">
              <span>{data[hoveredIdx].date}</span>
              <span className="tabular-nums">
                {primaryLabel}: <strong>{data[hoveredIdx].count}</strong>
                {secondaryLabel && (
                  <>
                    {' · '}
                    {secondaryLabel}: <strong>{data[hoveredIdx].secondaryCount ?? 0}</strong>
                  </>
                )}
              </span>
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={title}
          >
            {yTicks.map((tick) => {
              const y = padTop + innerH - (tick / yCeiling) * innerH;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-[#3d4044]"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-[#646669]"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {data.map((point, idx) => {
              const cx = padLeft + idx * barSlotW + barSlotW / 2;
              const primaryH = (point.count / yCeiling) * innerH;
              const secVal = point.secondaryCount ?? 0;
              const secH = (secVal / yCeiling) * innerH;
              const yPrimary = padTop + innerH - primaryH;
              const ySec = yPrimary - secH;

              return (
                <g
                  key={point.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={padLeft + idx * barSlotW}
                    y={padTop}
                    width={barSlotW}
                    height={innerH}
                    fill="transparent"
                  />
                  <rect
                    x={cx - barW / 2}
                    y={yPrimary}
                    width={barW}
                    height={Math.max(0, primaryH)}
                    rx="2"
                    fill={primaryColor}
                    opacity={hoveredIdx === idx ? 1 : 0.88}
                  />
                  {secondaryLabel && secH > 0 && (
                    <rect
                      x={cx - barW / 2}
                      y={ySec}
                      width={barW}
                      height={Math.max(0, secH)}
                      rx="2"
                      fill={secondaryColor}
                      opacity={hoveredIdx === idx ? 1 : 0.85}
                    />
                  )}
                  {(idx % labelStep === 0 || idx === data.length - 1) && (
                    <text
                      x={cx}
                      y={height - 8}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-[#646669]"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {point.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

interface HorizontalDistributionProps {
  title: string;
  subtitle?: string;
  buckets: BucketDistributionPoint[];
  accentColor?: string;
  emptyMessage?: string;
}

export function AdminDistributionCard({
  title,
  subtitle,
  buckets,
  accentColor = '#e2b714',
  emptyMessage = 'No test results in this range yet.',
}: HorizontalDistributionProps) {
  const totalCount = buckets.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-[#3d4044] dark:bg-[#26282b]">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-[#d1d0c5]">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9ea0a6]">{subtitle}</p>
        )}
      </div>

      {totalCount === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-3 font-mono text-xs tabular-nums">
          {buckets.map((b) => (
            <div key={b.label} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-sans text-slate-700 dark:text-[#d1d0c5]">{b.label}</span>
                <span className="text-slate-500 dark:text-[#9ea0a6]">
                  {b.count} ({b.percentage}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1e2022]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(b.count > 0 ? 4 : 0, b.percentage)}%`,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface UserProgressPoint {
  label: string;
  wpm: number;
  accuracy: number;
}

export function UserProgressChart({ points }: { points: UserProgressPoint[] }) {
  if (points.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 dark:border-[#3d4044] dark:text-[#646669]">
        No typing tests recorded for this user yet.
      </div>
    );
  }

  const safePoints = points.length === 1 ? [points[0], points[0]] : points;
  const width = 620;
  const height = 190;
  const padLeft = 36;
  const padRight = 36;
  const padTop = 16;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxWpm = Math.max(60, ...safePoints.map((p) => p.wpm));
  const yMax = Math.ceil(maxWpm / 20) * 20;

  const xFor = (idx: number) =>
    padLeft + (idx / Math.max(1, safePoints.length - 1)) * innerW;
  const yWpm = (v: number) => padTop + innerH - (Math.max(0, v) / yMax) * innerH;
  const yAcc = (v: number) => padTop + innerH - (Math.max(0, Math.min(100, v)) / 100) * innerH;

  const wpmLine = safePoints.map((p, i) => `${xFor(i).toFixed(1)},${yWpm(p.wpm).toFixed(1)}`).join(' ');
  const accLine = safePoints
    .map((p, i) => `${xFor(i).toFixed(1)},${yAcc(p.accuracy).toFixed(1)}`)
    .join(' ');

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800 dark:text-[#d1d0c5]">
          Typing Speed & Accuracy Progression
        </span>
        <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-[#9ea0a6]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-3.5 rounded-xs bg-[#e2b714]" />
            <span>WPM</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-3.5 rounded-xs bg-[#10b981]" />
            <span>Accuracy (%)</span>
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible" role="img" aria-label="User progress over time">
        {[0, 0.5, 1].map((r) => {
          const y = padTop + innerH - r * innerH;
          return (
            <g key={r}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-[#3d4044]"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-[#646669]"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(yMax * r)}
              </text>
              <text
                x={width - padRight + 6}
                y={y + 3.5}
                textAnchor="start"
                fill="#10b981"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(100 * r)}%
              </text>
            </g>
          );
        })}

        <polyline fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" points={accLine} />
        <polyline fill="none" stroke="#e2b714" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={wpmLine} />

        {safePoints.map((p, idx) => (
          <circle key={idx} cx={xFor(idx)} cy={yWpm(p.wpm)} r="2.8" fill="#e2b714" />
        ))}
      </svg>
    </div>
  );
}
