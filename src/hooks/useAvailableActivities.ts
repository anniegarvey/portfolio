"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { lastDueDateBefore } from "@/lib/energy-planner/repeatSchedule";
import type { Activity, DayPlan } from "@/lib/energy-planner/schema";
import { projectedInstanceId } from "./dayPlanUtils";
import { fetchDayPlanForDate, getAllStoredDates } from "./utils";

export interface UncompletedActivity {
  activity: Activity;
  instanceId: string;
  fromDate: string;
  /** A missed repeat that carries over, rather than a left-undone one-off */
  carriedOver?: boolean;
}

interface OneOffPlanningState {
  uncompleted: UncompletedActivity[];
  /** Source activity IDs with a concrete instance in any day plan */
  scheduledOneOffIds: Set<string>;
  /** Source activity IDs whose instance is marked completed in any day plan */
  completedOneOffIds: Set<string>;
  /** False until the stored day plans have been read */
  loaded: boolean;
}

function processInstance(
  instance: {
    sourceActivityId: string;
    completed: boolean;
    isProjected?: boolean;
    id: string;
  },
  date: string,
  today: string,
  activityMap: Map<string, Activity>,
  state: OneOffPlanningState,
): void {
  if (instance.isProjected) return;

  const activity = activityMap.get(instance.sourceActivityId);
  if (!activity || activity.repeatConfig) return;

  state.scheduledOneOffIds.add(instance.sourceActivityId);

  if (instance.completed) {
    state.completedOneOffIds.add(instance.sourceActivityId);
  } else if (date < today) {
    state.uncompleted.push({
      activity,
      instanceId: instance.id,
      fromDate: date,
    });
  }
}

// A repeat set to carry over was missed if its last due day before today
// has neither a completed instance nor a skip (moving it off records a skip)
function findCarriedOver(
  activity: Activity,
  today: string,
  planByDate: Map<string, DayPlan | null>,
): UncompletedActivity | undefined {
  if (!activity.repeatConfig?.carryOver) return undefined;
  const dueDate = lastDueDateBefore(activity, today);
  if (!dueDate) return undefined;
  const plan = planByDate.get(dueDate);
  const handled =
    plan?.skippedSourceActivityIds?.includes(activity.id) ||
    plan?.plannedInstances.some(
      (i) => i.sourceActivityId === activity.id && i.completed,
    );
  if (handled) return undefined;
  return {
    activity,
    instanceId: projectedInstanceId(activity.id, dueDate),
    fromDate: dueDate,
    carriedOver: true,
  };
}

async function fetchOneOffPlanningState(
  today: string,
  activityMap: Map<string, Activity>,
): Promise<OneOffPlanningState> {
  const state: OneOffPlanningState = {
    uncompleted: [],
    scheduledOneOffIds: new Set<string>(),
    completedOneOffIds: new Set<string>(),
    loaded: true,
  };

  const storedDates = await getAllStoredDates();
  const dayPlans = await Promise.all(
    storedDates.map((d) => fetchDayPlanForDate(d)),
  );

  for (const [i, dayPlan] of dayPlans.entries()) {
    if (!dayPlan?.plannedInstances) continue;
    const date = storedDates[i];

    for (const instance of dayPlan.plannedInstances) {
      processInstance(instance, date, today, activityMap, state);
    }
  }

  const planByDate = new Map(storedDates.map((d, i) => [d, dayPlans[i]]));
  for (const activity of activityMap.values()) {
    const carried = findCarriedOver(activity, today, planByDate);
    if (carried) state.uncompleted.push(carried);
  }

  return state;
}

export interface UseAvailableActivitiesOptions {
  date: string;
  oneOffActivities: Activity[];
  activityMap: Map<string, Activity>;
  activitiesLoading: boolean;
  dayPlanVersion: number;
}

export function useAvailableActivities({
  date,
  oneOffActivities,
  activityMap,
  activitiesLoading,
  dayPlanVersion,
}: UseAvailableActivitiesOptions) {
  const [planningState, setPlanningState] = useState<OneOffPlanningState>(
    () => ({
      uncompleted: [],
      scheduledOneOffIds: new Set<string>(),
      completedOneOffIds: new Set<string>(),
      loaded: false,
    }),
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: dayPlanVersion intentionally triggers re-fetch after storage changes
  useEffect(() => {
    if (activitiesLoading) return;
    let cancelled = false;

    (async () => {
      const state = await fetchOneOffPlanningState(date, activityMap);
      if (!cancelled) setPlanningState(state);
    })();

    return () => {
      cancelled = true;
    };
  }, [activitiesLoading, date, dayPlanVersion, activityMap]);

  const scheduleActivity = useCallback((activityId: string) => {
    setPlanningState((prev) => {
      const scheduledOneOffIds = new Set(prev.scheduledOneOffIds);
      scheduledOneOffIds.add(activityId);
      return { ...prev, scheduledOneOffIds };
    });
  }, []);

  const unscheduleActivity = useCallback((activityId: string) => {
    setPlanningState((prev) => {
      const scheduledOneOffIds = new Set(prev.scheduledOneOffIds);
      const completedOneOffIds = new Set(prev.completedOneOffIds);
      scheduledOneOffIds.delete(activityId);
      completedOneOffIds.delete(activityId);
      return { ...prev, scheduledOneOffIds, completedOneOffIds };
    });
  }, []);

  // Until the day plans are read, every one-off would look unplanned and
  // planned ones would flash up on the ideas shelf
  const availableActivities = useMemo(
    () =>
      planningState.loaded
        ? oneOffActivities.filter(
            (a) =>
              !(
                planningState.scheduledOneOffIds.has(a.id) ||
                planningState.completedOneOffIds.has(a.id)
              ),
          )
        : [],
    [
      oneOffActivities,
      planningState.loaded,
      planningState.scheduledOneOffIds,
      planningState.completedOneOffIds,
    ],
  );

  return {
    availableActivities,
    planningStateLoaded: planningState.loaded,
    uncompletedActivities: planningState.uncompleted,
    scheduleActivity,
    unscheduleActivity,
  };
}
