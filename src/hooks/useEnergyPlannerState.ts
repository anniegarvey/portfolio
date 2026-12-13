"use client";

import { useCallback, useMemo } from "react";
import { getTodayDateString } from "@/lib/date";
import type {
  Activity,
  CapacityReading,
  ResolvedActivity,
} from "@/lib/energy-planner/schema";
import {
  isHardToStart as checkHardToStart,
  validateEnergyCapacity,
} from "@/lib/energy-planner/utils";
import { useActivities } from "./useActivities";
import { useAvailableActivities } from "./useAvailableActivities";
import { type MoveOptions, useDayPlan } from "./useDayPlan";
import { useEnergyTypes } from "./useEnergyTypes";
import { useHardToStartSettings } from "./useHardToStartSettings";
import { useZones } from "./useZones";

const EMPTY_READINGS: CapacityReading[] = [];

export function useEnergyPlannerState() {
  const {
    activities,
    oneOffActivities,
    repeatingActivities,
    isLoading: activitiesLoading,
    addActivity: addActivityBase,
    updateActivity: updateActivityBase,
    removeActivityState,
    recordPutOff,
    reorderActivities,
    reorderRepeatingActivities,
  } = useActivities();

  const {
    currentDate,
    dayPlan,
    dayPlanVersion,
    isLoading: dayPlanLoading,
    navigateToDate,
    goToPreviousDay,
    goToNextDay,
    goToToday,
    setDailyCapacity,
    recordCapacityReading,
    addActivityToDayPlan,
    removeFromPlan: removeFromPlanBase,
    toggleActivityCompletion,
    markActivityCompleteOnDate: markActivityCompleteOnDateBase,
    moveActivityToToday: moveActivityToTodayBase,
    moveActivityToUnplanned: moveActivityToUnplannedBase,
    reorderPlannedActivities,
    assignActivityToZone,
    deleteFromPlan,
    resolveActivities,
    moveActivityToDate: moveActivityToDateBase,
    skipActivity: skipActivityBase,
    resolveCarriedOver,
  } = useDayPlan(repeatingActivities, updateActivityBase);

  const {
    energyTypes,
    isLoading: typesLoading,
    addEnergyType,
    updateEnergyType,
    removeEnergyType,
  } = useEnergyTypes();

  const {
    zones,
    isLoading: zonesLoading,
    addZone,
    updateZone,
    removeZone,
    reorderZones,
  } = useZones();

  const activityMap = useMemo(
    () => new Map(activities.map((a) => [a.id, a])),
    [activities],
  );

  const resolvedActivities: ResolvedActivity[] = useMemo(
    () => resolveActivities(activityMap),
    [resolveActivities, activityMap],
  );

  const {
    availableActivities,
    planningStateLoaded,
    uncompletedActivities,
    scheduleActivity,
    unscheduleActivity,
  } = useAvailableActivities({
    date: currentDate,
    oneOffActivities,
    activityMap,
    activitiesLoading,
    dayPlanVersion,
  });

  const addActivity = useCallback(
    (activityData: Omit<Activity, "id" | "createdAt">) => {
      return addActivityBase(activityData);
    },
    [addActivityBase],
  );

  const addToPlan = useCallback(
    (activityId: string, zoneId?: string, knownActivity?: Activity) => {
      const activity = knownActivity ?? activityMap.get(activityId);
      if (!activity || activity.repeatConfig) {
        // Repeating activities are projected automatically — don't manually add
        return;
      }
      addActivityToDayPlan(activity, zoneId);
      scheduleActivity(activityId);
    },
    [activityMap, addActivityToDayPlan, scheduleActivity],
  );

  const removeFromPlan = useCallback(
    (instanceId: string) => {
      const instance = dayPlan.plannedInstances.find(
        (i) => i.id === instanceId,
      );
      const sourceActivityId = instance?.sourceActivityId;
      const activity = sourceActivityId
        ? activityMap.get(sourceActivityId)
        : undefined;

      removeFromPlanBase(instanceId);

      if (activity && !activity.repeatConfig && sourceActivityId) {
        unscheduleActivity(sourceActivityId);
      }
    },
    [
      removeFromPlanBase,
      dayPlan.plannedInstances,
      activityMap,
      unscheduleActivity,
    ],
  );

  const carriedOverItem = useCallback(
    (instanceId: string) =>
      uncompletedActivities.find(
        (u) => u.carriedOver && u.instanceId === instanceId,
      ),
    [uncompletedActivities],
  );

  const markActivityCompleteOnDate = useCallback(
    async (instanceId: string, date: string) => {
      const carried = carriedOverItem(instanceId);
      if (carried) {
        await resolveCarriedOver(carried.activity, date, "complete");
        return;
      }
      await markActivityCompleteOnDateBase(instanceId, date);
    },
    [carriedOverItem, resolveCarriedOver, markActivityCompleteOnDateBase],
  );

  const moveActivityToUnplanned = useCallback(
    async (instanceId: string, fromDate: string) => {
      // For a missed repeat, "unplan" skips it until it is next due
      const carried = carriedOverItem(instanceId);
      if (carried) {
        await resolveCarriedOver(carried.activity, fromDate, "skip");
        recordPutOff(carried.activity.id, fromDate);
        return;
      }

      let sourceActivityId: string | undefined;

      if (fromDate === currentDate) {
        const instance = dayPlan.plannedInstances.find(
          (i) => i.id === instanceId,
        );
        sourceActivityId = instance?.sourceActivityId;
      } else {
        const uncompletedItem = uncompletedActivities.find(
          (u) => u.instanceId === instanceId,
        );
        sourceActivityId = uncompletedItem?.activity.id;
      }

      const activity = sourceActivityId
        ? activityMap.get(sourceActivityId)
        : undefined;

      await moveActivityToUnplannedBase(instanceId, fromDate);

      // Taking a left-undone activity off a past day puts it off again
      if (sourceActivityId && fromDate < getTodayDateString()) {
        recordPutOff(sourceActivityId, fromDate);
      }

      if (activity && !activity.repeatConfig && sourceActivityId) {
        unscheduleActivity(sourceActivityId);
      }
    },
    [
      carriedOverItem,
      resolveCarriedOver,
      moveActivityToUnplannedBase,
      uncompletedActivities,
      dayPlan.plannedInstances,
      activityMap,
      currentDate,
      unscheduleActivity,
      recordPutOff,
    ],
  );

  const sourceIdOf = useCallback(
    (instanceId: string) =>
      dayPlan.plannedInstances.find((i) => i.id === instanceId)
        ?.sourceActivityId,
    [dayPlan.plannedInstances],
  );

  // Skipping, or moving to a later day, counts as putting the activity off
  const skipActivity = useCallback(
    (instanceId: string) => {
      const sourceActivityId = sourceIdOf(instanceId);
      // Skip first: it saves the activity's next due date from a snapshot,
      // and recording after it keeps the put-off date
      skipActivityBase(instanceId);
      if (sourceActivityId) recordPutOff(sourceActivityId, currentDate);
    },
    [sourceIdOf, skipActivityBase, recordPutOff, currentDate],
  );

  const moveActivityToDate = useCallback(
    async (instanceId: string, targetDate: string, options?: MoveOptions) => {
      const sourceActivityId = sourceIdOf(instanceId);
      await moveActivityToDateBase(instanceId, targetDate, options);
      if (sourceActivityId && targetDate > currentDate) {
        recordPutOff(sourceActivityId, currentDate);
      }
    },
    [sourceIdOf, moveActivityToDateBase, recordPutOff, currentDate],
  );

  // Bringing a left-undone activity forward from a past day puts it off
  const moveActivityToToday = useCallback(
    async (instanceId: string, fromDate: string) => {
      const item = uncompletedActivities.find(
        (u) => u.instanceId === instanceId,
      );
      if (item?.carriedOver) {
        await resolveCarriedOver(item.activity, fromDate, "moveToToday");
      } else {
        await moveActivityToTodayBase(instanceId, fromDate);
      }
      if (item) recordPutOff(item.activity.id, fromDate);
    },
    [
      uncompletedActivities,
      resolveCarriedOver,
      moveActivityToTodayBase,
      recordPutOff,
    ],
  );

  const { settings: hardToStartSettings, setSettings: setHardToStartSettings } =
    useHardToStartSettings();

  const isHardToStart = useCallback(
    (activity: Activity) =>
      checkHardToStart(activity, getTodayDateString(), hardToStartSettings),
    [hardToStartSettings],
  );

  const removeActivity = useCallback(
    async (activityId: string) => {
      const instanceToRemove = dayPlan.plannedInstances.find(
        (i) => i.sourceActivityId === activityId,
      );
      if (instanceToRemove) {
        deleteFromPlan(instanceToRemove.id);
      }
      removeActivityState(activityId);
    },
    [removeActivityState, deleteFromPlan, dayPlan.plannedInstances],
  );

  const { usage: energyUsage, warnings: capacityWarnings } = useMemo(
    () =>
      validateEnergyCapacity(
        resolvedActivities,
        energyTypes,
        dayPlan.dailyCapacity,
      ),
    [resolvedActivities, energyTypes, dayPlan.dailyCapacity],
  );

  const handleUpdateActivity = useCallback(
    (activity: Activity) => {
      const projectedInstance = dayPlan.plannedInstances.find(
        (i) => i.sourceActivityId === activity.id && i.isProjected,
      );

      if (projectedInstance) {
        if (activity.repeatConfig) {
          // If it's still repeating but updated (e.g., date changed),
          // remove the old projection so `useDayPlan` can re-evaluate it.
          deleteFromPlan(projectedInstance.id);
        } else {
          // Converted from repeating to one-off: replace the projection with a
          // concrete instance and mark it as scheduled in the index.
          addActivityToDayPlan(activity, projectedInstance.zoneId);
          scheduleActivity(activity.id);
        }
      }

      updateActivityBase(activity);
    },
    [
      updateActivityBase,
      deleteFromPlan,
      dayPlan.plannedInstances,
      addActivityToDayPlan,
      scheduleActivity,
    ],
  );

  const isLoading =
    activitiesLoading ||
    dayPlanLoading ||
    typesLoading ||
    zonesLoading ||
    !planningStateLoaded;

  return {
    oneOffActivities,
    isLoading,
    addActivity,
    updateActivity: handleUpdateActivity,
    removeActivity,
    dailyCapacity: dayPlan.dailyCapacity,
    setDailyCapacity,
    capacityReadings: dayPlan.capacityReadings ?? EMPTY_READINGS,
    recordCapacityReading,
    currentDate,
    dayPlan,
    resolvedActivities,
    navigateToDate,
    goToPreviousDay,
    goToNextDay,
    goToToday,
    addToPlan,
    removeFromPlan,
    toggleActivityCompletion,
    markActivityCompleteOnDate,
    moveActivityToToday,
    moveActivityToUnplanned,
    moveActivityToDate,
    energyUsage,
    capacityWarnings,
    uncompletedActivities,
    availableActivities,
    repeatingActivities,
    energyTypes,
    addEnergyType,
    updateEnergyType,
    removeEnergyType,
    reorderPlannedActivities,
    reorderActivities,
    reorderRepeatingActivities,
    zones,
    addZone,
    updateZone,
    removeZone,
    reorderZones,
    assignActivityToZone,
    skipActivity,
    hardToStartSettings,
    setHardToStartSettings,
    isHardToStart,
  };
}
