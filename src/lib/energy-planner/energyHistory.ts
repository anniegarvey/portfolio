import { getPreviousDay } from "@/lib/date";
import { CHANGE_REASONS } from "./capacityReadings";
import type { Activity, DayPlan, EnergyCost } from "./schema";

/** How many days, ending today, the energy history chart covers. */
export const ENERGY_HISTORY_DAYS = 30;

export interface HistoryReading {
  /** ISO time, or null for a capacity set before readings were kept */
  at: string | null;
  capacity: EnergyCost;
  changedBy?: string[];
}

export interface HistoryDay {
  date: string;
  /** In the order taken: the starting pace first, then each recheck */
  readings: HistoryReading[];
  /** Energy of the activities marked done that day, by energy type */
  used: EnergyCost;
}

/** One entry per day, oldest first; null where nothing was recorded */
export type EnergyHistory = { date: string; day: HistoryDay | null }[];

function readingsOf(plan: DayPlan): HistoryReading[] {
  if (plan.capacityReadings?.length) {
    return [...plan.capacityReadings]
      .sort((a, b) => a.at.localeCompare(b.at))
      .map(({ at, capacity, changedBy }) => ({ at, capacity, changedBy }));
  }
  // Days from before readings were kept: a capacity someone set (the
  // default is all zeros) counts as that day's only reading
  const set = Object.values(plan.dailyCapacity).some((v) => v > 0);
  return set ? [{ at: null, capacity: plan.dailyCapacity }] : [];
}

function usedOn(plan: DayPlan, activities: Map<string, Activity>): EnergyCost {
  const used: EnergyCost = {};
  for (const instance of plan.plannedInstances) {
    if (!instance.completed) continue;
    const cost = activities.get(instance.sourceActivityId)?.energyCost ?? {};
    for (const [type, value] of Object.entries(cost)) {
      used[type] = (used[type] ?? 0) + value;
    }
  }
  return used;
}

/**
 * The last `days` days ending `today`. A day with no readings and nothing
 * marked done is a gap (null), so missing days aren't drawn as zero.
 */
export function buildEnergyHistory(
  plans: DayPlan[],
  activities: Activity[],
  today: string,
  days = ENERGY_HISTORY_DAYS,
): EnergyHistory {
  const byDate = new Map(plans.map((p) => [p.date, p]));
  const activityMap = new Map(activities.map((a) => [a.id, a]));
  const history: EnergyHistory = [];
  for (let i = 0, date = today; i < days; i++, date = getPreviousDay(date)) {
    const plan = byDate.get(date);
    const readings = plan ? readingsOf(plan) : [];
    const used = plan ? usedOn(plan, activityMap) : {};
    const empty =
      readings.length === 0 && !Object.values(used).some((v) => v > 0);
    history.unshift({ date, day: empty ? null : { date, readings, used } });
  }
  return history;
}

export interface ReasonShift {
  reason: string;
  /** How many rechecks named this reason */
  count: number;
  /** By energy type: the average change from the reading before */
  averageShift: EnergyCost;
}

/**
 * For each "what changed it" reason, how often it was picked and how far
 * each energy type moved on average from the reading before. The preset
 * reasons come first, in their usual order.
 */
export function tallyReasons(history: EnergyHistory): ReasonShift[] {
  const totals = new Map<string, { count: number; sums: EnergyCost }>();
  for (const { day } of history) {
    day?.readings.forEach((reading, i) => {
      if (i === 0) return;
      const before = day.readings[i - 1].capacity;
      for (const reason of reading.changedBy ?? []) {
        const entry = totals.get(reason) ?? { count: 0, sums: {} };
        entry.count++;
        const types = new Set([
          ...Object.keys(before),
          ...Object.keys(reading.capacity),
        ]);
        for (const type of types) {
          entry.sums[type] =
            (entry.sums[type] ?? 0) +
            (reading.capacity[type] ?? 0) -
            (before[type] ?? 0);
        }
        totals.set(reason, entry);
      }
    });
  }
  const order = (reason: string) => {
    const i = (CHANGE_REASONS as readonly string[]).indexOf(reason);
    return i === -1 ? CHANGE_REASONS.length : i;
  };
  return [...totals.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([reason, { count, sums }]) => ({
      reason,
      count,
      averageShift: Object.fromEntries(
        Object.entries(sums).map(([type, sum]) => [
          type,
          Math.round(sum / count),
        ]),
      ),
    }));
}
