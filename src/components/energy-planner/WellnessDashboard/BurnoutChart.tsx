import type { BurnoutCheckIn, WellnessEntry } from "@/lib/wellness/schema";
import {
  AxisDates,
  ChartCard,
  ChartHeader,
  MetricLabel,
  Stats,
} from "./chartStyles";
import { formatShortDate } from "./format";

const CHART_W = 600;
const CHART_H = 160;
const PAD_L = 28;
const PAD_R = 12;
const PAD_T = 12;
const PAD_B = 12;
const PLOT_W = CHART_W - PAD_L - PAD_R;
const PLOT_H = CHART_H - PAD_T - PAD_B;

const ZONE_FILL = {
  green: "var(--color-secondary-500)",
  amber: "var(--color-orange-500)",
  red: "var(--color-rose-500)",
} as const;

/** Ticked warning signs per check, coloured by the zone each check landed in. */
export function BurnoutChart({
  entries,
  burnout,
}: {
  /** Oldest first */
  entries: WellnessEntry[];
  burnout?: BurnoutCheckIn;
}) {
  const checks = entries.flatMap((e) =>
    e.burnout ? [{ date: e.date, ...e.burnout }] : [],
  );
  if (checks.length === 0) return null;

  const counts = checks.map((c) => c.ticked.length);
  const max = Math.max(...counts, burnout ? burnout.redAt + 2 : 0, 5);
  const yOf = (n: number) => PAD_T + (1 - n / max) * PLOT_H;
  const slot = PLOT_W / checks.length;
  const barW = Math.min(28, slot * 0.6);
  const latest = checks[checks.length - 1];

  const thresholds = burnout
    ? [
        { n: burnout.amberAt, colour: ZONE_FILL.amber },
        { n: burnout.redAt, colour: ZONE_FILL.red },
      ]
    : [];

  return (
    <ChartCard>
      <ChartHeader>
        <MetricLabel>Burnout warning signs</MetricLabel>
        {latest && (
          <Stats>
            <span>
              Latest <strong>{latest.ticked.length}</strong> of {latest.outOf}
            </span>
          </Stats>
        )}
      </ChartHeader>
      <svg
        aria-label="Burnout warning signs over time"
        height={CHART_H}
        preserveAspectRatio="none"
        role="img"
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        width="100%"
      >
        <line
          stroke="currentColor"
          strokeOpacity={0.15}
          x1={PAD_L}
          x2={CHART_W - PAD_R}
          y1={yOf(0)}
          y2={yOf(0)}
        />
        <text
          dominantBaseline="middle"
          fill="currentColor"
          fillOpacity={0.5}
          fontSize={11}
          textAnchor="end"
          x={PAD_L - 8}
          y={yOf(0)}
        >
          0
        </text>
        {thresholds.map((t) => (
          <g key={t.n}>
            <line
              stroke={t.colour}
              strokeDasharray="5 4"
              strokeOpacity={0.7}
              vectorEffect="non-scaling-stroke"
              x1={PAD_L}
              x2={CHART_W - PAD_R}
              y1={yOf(t.n)}
              y2={yOf(t.n)}
            />
            <text
              dominantBaseline="middle"
              fill="currentColor"
              fillOpacity={0.5}
              fontSize={11}
              textAnchor="end"
              x={PAD_L - 8}
              y={yOf(t.n)}
            >
              {t.n}
            </text>
          </g>
        ))}
        {checks.map((c, i) => {
          const h = Math.max(2, yOf(0) - yOf(c.ticked.length));
          return (
            <rect
              fill={ZONE_FILL[c.zone]}
              height={h}
              key={`${c.date}-${i}`}
              rx={3}
              width={barW}
              x={PAD_L + slot * i + (slot - barW) / 2}
              y={yOf(0) - h}
            >
              <title>
                {formatShortDate(c.date)}: {c.ticked.length} signs ({c.zone})
              </title>
            </rect>
          );
        })}
      </svg>
      {checks.length > 1 && (
        <AxisDates aria-hidden>
          <span>{formatShortDate(checks[0].date)}</span>
          <span>{formatShortDate(latest.date)}</span>
        </AxisDates>
      )}
    </ChartCard>
  );
}
