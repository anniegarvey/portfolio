import { styled } from "next-yak";
import { useEffect, useId, useState } from "react";
import { getTodayDateString } from "@/lib/date";
import {
  buildEnergyHistory,
  ENERGY_HISTORY_DAYS,
  type EnergyHistory,
  tallyReasons,
} from "@/lib/energy-planner/energyHistory";
import {
  type DayPlan,
  DEFAULT_ENERGY_TYPES,
  type EnergyTypeConfig,
} from "@/lib/energy-planner/schema";
import {
  fetchActivities,
  fetchAllDayPlanDates,
  fetchDayPlan,
  fetchEnergyTypes,
} from "@/lib/energy-planner/storage";
import { EnergyHistoryChart } from "./EnergyHistoryChart";
import { ReasonTally } from "./ReasonTally";

/**
 * How each energy type's readings and use moved over the last month: one
 * chart per type, then which recheck reasons went with bigger shifts.
 */
export function CapacityHistory() {
  const [data, setData] = useState<{
    history: EnergyHistory;
    types: EnergyTypeConfig[];
  } | null>(null);
  const titleId = useId();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const today = getTodayDateString();
      const dates = (await fetchAllDayPlanDates()).filter((d) => d <= today);
      const plans = await Promise.all(
        dates.slice(-ENERGY_HISTORY_DAYS).map((d) => fetchDayPlan(d)),
      );
      const [activities, types] = await Promise.all([
        fetchActivities(),
        fetchEnergyTypes(),
      ]);
      if (cancelled) return;
      setData({
        history: buildEnergyHistory(
          plans.filter((p): p is DayPlan => p !== null),
          activities,
          today,
        ),
        types: types ?? DEFAULT_ENERGY_TYPES,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data?.history.some(({ day }) => day)) return null;

  const days = data.history.flatMap(({ day }) => (day ? [day] : []));
  const rechecked = days.filter((d) => d.readings.length > 1);
  const rose = rechecked.filter((d) => {
    const first = d.readings[0].capacity;
    const last = d.readings[d.readings.length - 1].capacity;
    return Object.keys(last).some((t) => last[t] > (first[t] ?? 0));
  }).length;

  return (
    <Section aria-labelledby={titleId}>
      <div>
        <Title id={titleId}>Energy readings</Title>
        <Hint>
          {rechecked.length === 0
            ? "Your readings and the energy you used over the last 30 days. Recheck later in the day to see how it compares with your starting pace."
            : `On ${rose} of ${rechecked.length} rechecked ${rechecked.length === 1 ? "day" : "days"} in the last 30, some energy rose after the starting pace. Hover or tap a day for its readings.`}
        </Hint>
      </div>
      {data.types.map((type) => (
        <EnergyHistoryChart history={data.history} key={type.id} type={type} />
      ))}
      <ReasonTally reasons={tallyReasons(data.history)} types={data.types} />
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
