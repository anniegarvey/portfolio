import { useEffect, useState } from "react";
import { isToday } from "@/lib/date";
import {
  isRecheckDue,
  recheckDueAt,
} from "@/lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import type { CapacityReading } from "@/lib/energy-planner/schema";

interface StartingPace {
  /** Today's only reading so far, while it is still provisional. */
  start: CapacityReading | null;
  /** When the recheck is offered, while it isn't yet. */
  recheckAt: Date | null;
  isDue: boolean;
  /** Whether finishing an activity would bring the recheck forward. */
  sooner: boolean;
}

/**
 * Today's starting pace and when its recheck comes, re-rendering when the
 * delay runs out so the offer appears on its own.
 */
export function useStartingPace(): StartingPace {
  const { capacityReadings, resolvedActivities, currentDate } =
    useEnergyPlanner();
  const [now, setNow] = useState(() => new Date());

  const start =
    isToday(currentDate) && capacityReadings.length === 1
      ? capacityReadings[0]
      : null;
  const completedCount = resolvedActivities.filter(
    (r) => r.instance.completed,
  ).length;
  const isDue = isRecheckDue(capacityReadings, completedCount, now);

  useEffect(() => {
    if (!start || isDue) return;
    const wait = recheckDueAt(start, completedCount).getTime() - Date.now();
    const timer = setTimeout(() => setNow(new Date()), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [start, isDue, completedCount]);

  return {
    start,
    isDue,
    sooner: completedCount === 0,
    recheckAt: start && !isDue ? recheckDueAt(start, completedCount) : null,
  };
}
