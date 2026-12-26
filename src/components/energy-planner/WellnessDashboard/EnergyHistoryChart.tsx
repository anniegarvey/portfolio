import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { formatReadingTime } from "@/lib/energy-planner/capacityReadings";
import type {
  EnergyHistory,
  HistoryDay,
} from "@/lib/energy-planner/energyHistory";
import type { EnergyTypeConfig } from "@/lib/energy-planner/schema";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { EnergyTypeInfo } from "../EnergyTypeInfo";
import { ChartCard, ChartHeader, MetricLabel } from "./chartStyles";
import { formatShortDate } from "./format";

const HEIGHT = 200;
const PAD = { left: 30, right: 8, top: 10, bottom: 22 };

// Drawn at the card's real width, so dots stay round and labels stay readable
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function describeDay(day: HistoryDay, typeId: string): string {
  const parts = day.readings.map((r, i) => {
    const kind =
      i === 0
        ? day.readings.length > 1
          ? "starting pace"
          : "reading"
        : i === day.readings.length - 1
          ? "latest"
          : "recheck";
    const time = r.at ? ` at ${formatReadingTime(r.at)}` : "";
    const why = r.changedBy?.length ? ` (${r.changedBy.join(", ")})` : "";
    return `${kind} ${r.capacity[typeId] ?? 0}${time}${why}`;
  });
  parts.push(`used ${day.used[typeId] ?? 0} on done activities`);
  return `${formatShortDate(day.date)}: ${parts.join(", ")}`;
}

interface EnergyHistoryChartProps {
  history: EnergyHistory;
  type: EnergyTypeConfig;
}

/**
 * Each day's line runs from the starting pace (hollow dot) to the latest
 * reading (filled dot), with rechecks in between as ticks, over a soft bar
 * of energy used on activities marked done.
 */
export function EnergyHistoryChart({ history, type }: EnergyHistoryChartProps) {
  const { ref, width } = useWidth();
  const [selected, setSelected] = useState<HistoryDay | null>(null);
  const days = history.length;
  const values = history.flatMap(({ day }) =>
    day
      ? [
          day.used[type.id] ?? 0,
          ...day.readings.map((r) => r.capacity[type.id] ?? 0),
        ]
      : [],
  );
  const top = Math.max(100, Math.ceil(Math.max(0, ...values) / 25) * 25);
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (plotW * (i + 0.5)) / days;
  const y = (v: number) => PAD.top + plotH * (1 - v / top);
  const barW = Math.max(3, Math.min(14, (plotW / days) * 0.55));
  const ticks = Array.from({ length: top / 25 + 1 }, (_, i) => i * 25);
  const labelEvery = width < 520 ? 7 : 3;
  const color = type.color;

  return (
    <ChartCard>
      <ChartHeader>
        <MetricLabel>
          <TypeName>
            <EnergyTypeIcon size={16} type={type} />
            {type.label}
            <EnergyTypeInfo type={type} />
          </TypeName>
        </MetricLabel>
      </ChartHeader>
      <Key aria-hidden>
        <KeyItem>
          <svg aria-hidden="true" height="14" width="14">
            <circle
              cx="7"
              cy="7"
              fill="var(--chart-surface)"
              r="4.5"
              stroke={color}
              strokeWidth="2"
            />
          </svg>
          Starting pace
        </KeyItem>
        <KeyItem>
          <svg aria-hidden="true" height="14" width="14">
            <line stroke={color} strokeWidth="2" x1="2" x2="12" y1="7" y2="7" />
          </svg>
          Recheck in between
        </KeyItem>
        <KeyItem>
          <svg aria-hidden="true" height="14" width="14">
            <circle cx="7" cy="7" fill={color} r="5" />
          </svg>
          Latest reading
        </KeyItem>
        <KeyItem>
          <svg aria-hidden="true" height="14" width="14">
            <rect
              fill={color}
              height="12"
              opacity="0.25"
              rx="3"
              width="10"
              x="2"
              y="1"
            />
          </svg>
          Used on done activities
        </KeyItem>
      </Key>
      <Plot ref={ref}>
        {/* A group, not an image, as each day inside is a button */}
        {/* biome-ignore lint/a11y/useSemanticElements: an svg can't be a fieldset */}
        <svg
          aria-label={`${type.label}: capacity readings and energy used, last ${days} days`}
          height={HEIGHT}
          role="group"
          width={width}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line
                stroke="currentColor"
                strokeOpacity={v === 0 ? 0.2 : 0.08}
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(v)}
                y2={y(v)}
              />
              <text
                dominantBaseline="middle"
                fill="currentColor"
                fillOpacity={0.6}
                fontSize={11}
                textAnchor="end"
                x={PAD.left - 6}
                y={y(v)}
              >
                {v}
              </text>
            </g>
          ))}
          {history.map(({ date }, i) =>
            (days - 1 - i) % labelEvery === 0 ? (
              <text
                fill="currentColor"
                fillOpacity={0.6}
                fontSize={11}
                key={date}
                // The newest date sits at the right edge, so it ends there
                textAnchor={i === days - 1 ? "end" : "middle"}
                x={i === days - 1 ? width - PAD.right : x(i)}
                y={HEIGHT - 6}
              >
                {formatShortDate(date)}
              </text>
            ) : null,
          )}
          {history.map(({ date, day }, i) => {
            if (!day) return null;
            const cx = x(i);
            const used = day.used[type.id] ?? 0;
            const levels = day.readings.map((r) => r.capacity[type.id] ?? 0);
            const first = levels[0];
            const last = levels[levels.length - 1];
            return (
              <g data-testid="history-day" key={date}>
                <title>{describeDay(day, type.id)}</title>
                {used > 0 && (
                  <rect
                    fill={color}
                    height={y(0) - y(used)}
                    opacity={0.25}
                    rx={4}
                    width={barW + 4}
                    x={cx - barW / 2 - 2}
                    y={y(used)}
                  />
                )}
                {/* Spans every reading, so a recheck below both ends
                    still sits on the day's line */}
                {levels.length > 1 && (
                  <line
                    stroke={color}
                    strokeWidth={2}
                    x1={cx}
                    x2={cx}
                    y1={y(Math.min(...levels))}
                    y2={y(Math.max(...levels))}
                  />
                )}
                {levels.slice(1, -1).map((v, k) => (
                  <line
                    data-testid="recheck-tick"
                    // biome-ignore lint/suspicious/noArrayIndexKey: readings in a day have no other stable key here
                    key={k}
                    stroke={color}
                    strokeWidth={2}
                    x1={cx - 4}
                    x2={cx + 4}
                    y1={y(v)}
                    y2={y(v)}
                  />
                ))}
                {levels.length > 1 && (
                  <circle
                    cx={cx}
                    cy={y(first)}
                    fill="var(--chart-surface)"
                    r={4}
                    stroke={color}
                    strokeWidth={2}
                  />
                )}
                {/* Drawn last; when a recheck came back the same as the
                    starting pace, it shows as a dot inside the ring */}
                {last !== undefined && (
                  <circle
                    cx={cx}
                    cy={y(last)}
                    fill={color}
                    r={levels.length > 1 && first === last ? 2.5 : 4.5}
                    stroke="var(--chart-surface)"
                    strokeWidth={levels.length > 1 && first === last ? 0 : 2}
                  />
                )}
                {/* A wider target than the marks: hover shows the title, a tap
                    or click shows the details under the chart. SVG has no
                    button element, so the rect takes the role. */}
                {/* biome-ignore lint/a11y/useSemanticElements: see above */}
                <rect
                  aria-label={describeDay(day, type.id)}
                  fill="transparent"
                  height={HEIGHT - PAD.bottom}
                  onClick={() => setSelected(day)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(day);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  width={plotW / days}
                  x={cx - plotW / days / 2}
                  y={0}
                />
              </g>
            );
          })}
        </svg>
      </Plot>
      <Detail aria-live="polite">
        {selected ? describeDay(selected, type.id) : ""}
      </Detail>
    </ChartCard>
  );
}

const TypeName = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
`;

// Matches ChartCard's background, so hollow dots and rings read as gaps
const surface = "light-dark(var(--surface), var(--tint-card))";

const Key = styled.div`
  --chart-surface: ${surface};
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-bottom: 8px;
  font-size: 0.78rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const KeyItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const Detail = styled.p`
  margin: 6px 0 0;
  min-height: 1.4em;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Plot = styled.div`
  --chart-surface: ${surface};
  width: 100%;
  overflow: hidden;
`;
