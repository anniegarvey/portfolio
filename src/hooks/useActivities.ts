"use client";

import { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { getTodayDateString } from "@/lib/date";
import type { Activity } from "@/lib/energy-planner/schema";
import { fetchActivities, storeActivities } from "@/lib/energy-planner/storage";
import { addPutOffDate } from "@/lib/energy-planner/utils";

export function useActivities() {
  const [activities, setActivitiesState] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load activities on mount
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    (async () => {
      const stored = await fetchActivities();
      if (cancelled) return;
      setActivitiesState(stored);
      setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save activities whenever they change (and loading is done)
  useEffect(() => {
    if (!isLoading) {
      storeActivities(activities);
    }
  }, [activities, isLoading]);

  const addActivity = (activityData: Omit<Activity, "id" | "createdAt">) => {
    const newActivity: Activity = {
      ...activityData,
      id: uuidv4(),
      createdAt: new Date(),
      // Ensure repeating activities have a nextDueDate
      ...(activityData.repeatConfig && {
        repeatConfig: {
          ...activityData.repeatConfig,
          nextDueDate:
            activityData.repeatConfig.nextDueDate || getTodayDateString(),
        },
      }),
    };

    setActivitiesState((prev) => [newActivity, ...prev]);
    return newActivity;
  };

  const updateActivity = (updatedActivity: Activity) => {
    setActivitiesState((prev) => {
      const index = prev.findIndex((a) => a.id === updatedActivity.id);
      if (index !== -1) {
        return prev.map((a) =>
          a.id === updatedActivity.id ? updatedActivity : a,
        );
      }
      // Not found — append (handles edge cases during migration)
      return [...prev, updatedActivity];
    });
  };

  // Functional update, so it can't undo a change made in the same tick (a
  // skip also advances the activity's next due date)
  const recordPutOff = (activityId: string, date: string) => {
    setActivitiesState((prev) =>
      prev.map((a) =>
        a.id === activityId
          ? { ...a, putOffDates: addPutOffDate(a.putOffDates, date) }
          : a,
      ),
    );
  };

  const removeActivityState = (activityId: string) => {
    setActivitiesState((prev) => {
      const filtered = prev.filter((a) => a.id !== activityId);
      return filtered.length !== prev.length ? filtered : prev;
    });
  };

  const reorderActivities = (newOrder: Activity[]) => {
    setActivitiesState(newOrder);
  };

  const reorderRepeatingActivities = (reorderedRepeating: Activity[]) => {
    setActivitiesState((prev) => {
      const repeatingIds = new Set(reorderedRepeating.map((a) => a.id));
      const nonRepeating = prev.filter((a) => !repeatingIds.has(a.id));
      // Preserve non-repeating activities, replace repeating subset in its new order
      return [...nonRepeating, ...reorderedRepeating];
    });
  };

  // Derived lists — memoized so consumers' useEffects don't re-fire on every render
  const { oneOffActivities, repeatingActivities } = useMemo(() => {
    const oneOff: Activity[] = [];
    const repeating: Activity[] = [];
    for (const a of activities) {
      (a.repeatConfig ? repeating : oneOff).push(a);
    }
    return { oneOffActivities: oneOff, repeatingActivities: repeating };
  }, [activities]);

  return {
    activities,
    oneOffActivities,
    repeatingActivities,
    isLoading,
    addActivity,
    updateActivity,
    removeActivityState,
    recordPutOff,
    reorderActivities,
    reorderRepeatingActivities,
  };
}
