import type { WpmSample } from '../utils/typingEngine';

interface PerformanceChartProps {
  samples: WpmSample[];
}

export function PerformanceChart({ samples }: PerformanceChartProps) {
  const safeSamples =
    samples.length >= 2
      ? samples
      : samples.length === 1
        ? [{ ...samples[0], second: 0 }, samples[0]]
        : [
            { second: 0, wpm: 0, rawWpm: 0, errors: 0 },
            { second: 1, wpm: 0, rawWpm: 0, errors: 0 },
          ];

  const width = 760;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxSpeed = Math.max(
    40,
    ...safeSamples.map((s) => Math.max(s.wpm, s.rawWpm))
  );
  const yCeiling = Math.ceil(maxSpeed / 20) * 20;
  const minSec = safeSamples[0].second;
  const maxSec = Math.max(minSec + 1, safeSamples[safeSamples.length - 1].second);

  const xFor = (sec: number) =>
    padLeft + ((sec - minSec) / (maxSec - minSec)) * innerW;
  const yFor = (val: number) =>
    padTop + innerH - (Math.max(0, val) / yCeiling) * innerH;

  const wpmPoints = safeSamples
    .map((s) => `${xFor(s.second).toFixed(1)},${yFor(s.wpm).toFixed(1)}`)
    .join(' ');
  const rawPoints = safeSamples
    .map((s) => `${xFor(s.second).toFixed(1)},${yFor(s.rawWpm).toFixed(1)}`)
    .join(' ');

  const areaPath = [
    `M ${xFor(safeSamples[0].second).toFixed(1)} ${(padTop + innerH).toFixed(1)}`,
    ...safeSamples.map(
      (s) => `L ${xFor(s.second).toFixed(1)} ${yFor(s.wpm).toFixed(1)}`
    ),
    `L ${xFor(safeSamples[safeSamples.length - 1].second).toFixed(1)} ${(padTop + innerH).toFixed(1)}`,
    'Z',
  ].join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(yCeiling * ratio));

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9ea0a6]">
        <span className="font-medium text-[#d1d0c5]">Speed Over Time (WPM)</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-sm bg-[#e2b714]" aria-hidden="true" />
            <span>Net WPM</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#9ea0a6]" aria-hidden="true" />
            <span>Raw WPM</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#ca4754]" aria-hidden="true" />
            <span>Errors</span>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Typing speed and raw speed chart over time"
        className="h-auto w-full overflow-visible"
      >
        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#3d4044"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#646669"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="#e2b714" fillOpacity="0.1" />

        <polyline
          fill="none"
          stroke="#9ea0a6"
          strokeWidth="1.75"
          strokeDasharray="4 4"
          points={rawPoints}
        />

        <polyline
          fill="none"
          stroke="#e2b714"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={wpmPoints}
        />

        {safeSamples.map((s, idx) => {
          const cx = xFor(s.second);
          const cy = yFor(s.wpm);
          return (
            <g key={`pt-${s.second}-${idx}`}>
              {s.errors > 0 && (
                <circle
                  cx={cx}
                  cy={yFor(Math.max(4, s.wpm))}
                  r="4"
                  fill="#ca4754"
                />
              )}
              <circle cx={cx} cy={cy} r="2.5" fill="#e2b714" />
            </g>
          );
        })}

        {safeSamples
          .filter((_, idx) => {
            const step = Math.max(1, Math.floor(safeSamples.length / 6));
            return idx === 0 || idx === safeSamples.length - 1 || idx % step === 0;
          })
          .map((s, idx) => (
            <text
              key={`x-${s.second}-${idx}`}
              x={xFor(s.second)}
              y={height - 6}
              textAnchor="middle"
              fill="#646669"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {s.second}s
            </text>
          ))}
      </svg>
    </div>
  );
}
