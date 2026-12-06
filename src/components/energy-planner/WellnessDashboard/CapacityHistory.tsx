import { styled } from "next-yak";
import { useEffect, useId, useState } from "react";
import {
  countDaysThatRose,
  formatReadingTime,
  type ReadingDay,
  summariseReadingDays,
} from "@/lib/energy-planner/capacityReadings";
import {
  DEFAULT_ENERGY_TYPES,
  type EnergyTypeConfig,
} from "@/lib/energy-planner/schema";
import {
  fetchAllDayPlanDates,
  fetchDayPlan,
  fetchEnergyTypes,
} from "@/lib/energy-planner/storage";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { formatEntryDate } from "./format";

/** How many recent day plans the history looks through. */
const HISTORY_DAYS = 14;

/**
 * Starting pace next to the latest reading for recent days, so patterns
 * (like mornings that always rise after coffee) show over a week or two.
 */
export function CapacityHistory() {
  const [data, setData] = useState<{
    days: ReadingDay[];
    types: EnergyTypeConfig[];
  } | null>(null);
  const titleId = useId();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const dates = (await fetchAllDayPlanDates()).slice(-HISTORY_DAYS);
      const plans = await Promise.all(dates.map((d) => fetchDayPlan(d)));
      const types = (await fetchEnergyTypes()) ?? DEFAULT_ENERGY_TYPES;
      if (cancelled) return;
      setData({
        days: summariseReadingDays(plans.filter((p) => p !== null)),
        types,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data || data.days.length === 0) return null;

  const { rose, rechecked } = countDaysThatRose(data.days);

  return (
    <Section aria-labelledby={titleId}>
      <div>
        <Title id={titleId}>Energy readings</Title>
        <Hint>
          {rechecked === 0
            ? "Your starting pace each day. Recheck later in the day to see how it compares."
            : `On ${rose} of ${rechecked} rechecked ${rechecked === 1 ? "day" : "days"}, some energy rose after the starting pace.`}
        </Hint>
      </div>
      <Days>
        {data.days.map((day) => {
          const first = day.readings[0];
          const last = day.readings[day.readings.length - 1];
          const reasons = [
            ...new Set(day.readings.flatMap((r) => r.changedBy ?? [])),
          ];
          return (
            <DayCard key={day.date}>
              <DayHead>
                <DayDate>{formatEntryDate(day.date)}</DayDate>
                <Times>
                  {formatReadingTime(first.at)}
                  {last !== first && ` → ${formatReadingTime(last.at)}`}
                </Times>
              </DayHead>
              <Levels>
                {data.types.map((type) => {
                  const from = first.capacity[type.id] ?? 0;
                  const to = last.capacity[type.id] ?? 0;
                  const change = day.change[type.id] ?? 0;
                  return (
                    <Level key={type.id}>
                      <LevelLabel>
                        <Dot $color={type.color} aria-hidden />
                        <EnergyTypeIcon size={14} type={type} />
                        {type.label}
                      </LevelLabel>
                      <LevelValue>
                        {from === to ? `${from}%` : `${from}% → ${to}%`}
                      </LevelValue>
                      <Change data-dir={Math.sign(change)}>
                        {change !== 0
                          ? `${change > 0 ? "+" : ""}${change}`
                          : ""}
                      </Change>
                    </Level>
                  );
                })}
              </Levels>
              {reasons.length > 0 && (
                <Reasons aria-label="What changed it">
                  {reasons.map((r) => (
                    <Reason key={r}>{r}</Reason>
                  ))}
                </Reasons>
              )}
            </DayCard>
          );
        })}
      </Days>
    </Section>
  );
}

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Title = styled.h2`
  font-size: 1.1rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
  margin: 0;
`;

const Hint = styled.p`
  margin: 4px 0 0;
  font-size: 0.9rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Days = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const DayCard = styled.article`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px 16px 20px;
  background-color: light-dark(white, oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  border-radius: 12px;
`;

const DayHead = styled.div`
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
`;

const DayDate = styled.span`
  font-size: 0.95rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const Times = styled.span`
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Levels = styled.div`
  display: grid;
  grid-template-columns: minmax(0, max-content) auto auto;
  align-items: center;
  gap: 8px 14px;
  justify-content: start;
`;

const Level = styled.div`
  display: contents;
`;

const LevelLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const Dot = styled.span<{ $color: string }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: ${({ $color }) => $color};
`;

const LevelValue = styled.span`
  font-size: 0.85rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const Change = styled.span`
  font-size: 0.8rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));

  &[data-dir="1"] {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }
`;

const Reasons = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Reason = styled.li`
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  background-color: light-dark(var(--color-primary-50), oklch(26% 0.06 292));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  color: light-dark(var(--color-primary-900), var(--color-primary-100));
`;
