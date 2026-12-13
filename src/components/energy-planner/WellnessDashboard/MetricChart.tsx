import { styled } from "next-yak";
import { useMemo } from "react";
import type { MetricSeries, TrendPoint } from "@/lib/wellness/trends";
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

function xOf(i: number, total: number): number {
  if (total <= 1) return PAD_L + PLOT_W / 2;
  return PAD_L + (i / (total - 1)) * PLOT_W;
}

function yOf(value: number): number {
  return PAD_T + (1 - (value - 1) / 4) * PLOT_H;
}

function buildSegments(
  points: TrendPoint[],
): Array<Array<{ x: number; y: number }>> {
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.value !== null) {
      current.push({ x: xOf(i, points.length), y: yOf(pt.value) });
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function MetricChart({ series }: { series: MetricSeries }) {
  const { points } = series;
  const rated = points.filter(
    (p): p is { date: string; value: number } => p.value !== null,
  );
  const segments = useMemo(() => buildSegments(points), [points]);
  const yLabels = [5, 4, 3, 2, 1] as const;

  const latest = rated[rated.length - 1]?.value;
  const average =
    rated.length > 0
      ? rated.reduce((sum, p) => sum + p.value, 0) / rated.length
      : undefined;

  const firstDate = points[0]?.date;
  const lastDate = points[points.length - 1]?.date;

  return (
    <ChartCard>
      <ChartHeader>
        <MetricLabel>
          {series.label}
          {series.isHistoricalOnly && (
            <HistoricalBadge aria-label="archived metric">
              {" "}
              (archived)
            </HistoricalBadge>
          )}
        </MetricLabel>
        {latest !== undefined && average !== undefined && (
          <Stats>
            <span>
              Latest <strong>{latest}</strong>
            </span>
            <span>
              Average <strong>{average.toFixed(1)}</strong>
            </span>
          </Stats>
        )}
      </ChartHeader>

      {rated.length === 0 ? (
        <EmptyChart>No rated values yet</EmptyChart>
      ) : (
        <>
          <svg
            aria-label={`${series.label} trend`}
            height={CHART_H}
            preserveAspectRatio="none"
            role="img"
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            width="100%"
          >
            {yLabels.map((v) => (
              <line
                key={v}
                stroke="currentColor"
                strokeDasharray={v === 1 || v === 5 ? undefined : "4 4"}
                strokeOpacity={v === 1 || v === 5 ? 0.15 : 0.08}
                x1={PAD_L}
                x2={CHART_W - PAD_R}
                y1={yOf(v)}
                y2={yOf(v)}
              />
            ))}
            {yLabels.map((v) => (
              <text
                dominantBaseline="middle"
                fill="currentColor"
                fillOpacity={0.5}
                fontSize={11}
                key={v}
                textAnchor="end"
                x={PAD_L - 8}
                y={yOf(v)}
              >
                {v}
              </text>
            ))}
            {/* Line segments; gaps are left honest */}
            {segments.map((seg) =>
              seg.length > 1 ? (
                <polyline
                  fill="none"
                  key={seg[0]?.x}
                  points={seg.map((p) => `${p.x},${p.y}`).join(" ")}
                  stroke="var(--color-primary-500)"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              ) : null,
            )}
            {points.map((pt, i) =>
              pt.value !== null ? (
                <circle
                  cx={xOf(i, points.length)}
                  cy={yOf(pt.value)}
                  fill="var(--color-primary-500)"
                  key={pt.date}
                  r={4}
                />
              ) : null,
            )}
          </svg>
          {firstDate && lastDate && firstDate !== lastDate && (
            <AxisDates aria-hidden>
              <span>{formatShortDate(firstDate)}</span>
              <span>{formatShortDate(lastDate)}</span>
            </AxisDates>
          )}
        </>
      )}
    </ChartCard>
  );
}

const HistoricalBadge = styled.span`
  font-size: 0.75rem;
  font-weight: 400;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const EmptyChart = styled.div`
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
