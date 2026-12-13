"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import type {
  Activity,
  EnergyCost,
  RepeatUnit,
} from "@/lib/energy-planner/schema";
import { getHelperOptions } from "@/lib/energy-planner/utils";

interface UseActivityFormProps {
  initialData?: Activity;
  initialContext?: {
    date: string; // The date we are viewing/planning for
    zoneId?: string; // The zone we clicked "Add Activity" from
  };
  onClose?: () => void;
  // Called after a new one-off activity is successfully created with context
  onCreated?: () => void;
  // Called after any new activity is created, with the type of activity
  onCreatedWithType?: (type: "one-off" | "repeating") => void;
}

export function useActivityForm({
  initialData,
  initialContext,
  onClose,
  onCreated,
  onCreatedWithType,
}: UseActivityFormProps) {
  const {
    addActivity,
    updateActivity,
    addToPlan,
    isLoading,
    zones,
    oneOffActivities,
    repeatingActivities,
  } = useEnergyPlanner();
  const formId = useId();
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(
    initialData?.description || "",
  );
  const [energyCost, setEnergyCost] = useState<EnergyCost>(
    initialData?.energyCost || { physical: 0, social: 0, executive: 0 },
  );
  const [factors, setFactors] = useState(
    initialData?.factors || {
      initiationDifficulty: 0,
      terminationDifficulty: 0,
      isRestorative: false,
    },
  );
  const [defaultZoneId, setDefaultZoneId] = useState(
    initialData?.defaultZoneId ||
      initialData?.repeatConfig?.defaultZoneId ||
      initialContext?.zoneId ||
      undefined,
  );

  const [reminderTime, setReminderTime] = useState(initialData?.reminderTime);
  const [firstStep, setFirstStep] = useState(initialData?.firstStep || "");
  const [helpers, setHelpers] = useState<string[]>(initialData?.helpers ?? []);

  // Repeating Activity State
  const [isRepeating, setIsRepeating] = useState(!!initialData?.repeatConfig);
  const [frequency, setFrequency] = useState(
    initialData?.repeatConfig?.frequency || 1,
  );
  const [unit, setUnit] = useState<RepeatUnit>(
    initialData?.repeatConfig?.unit || "days",
  );
  const [carryOver, setCarryOver] = useState(
    initialData?.repeatConfig?.carryOver ?? false,
  );
  // Default to initial context date only if creating a new repeating activity contextually
  const [nextDueDate, setNextDueDate] = useState(
    initialData?.repeatConfig?.nextDueDate || initialContext?.date || "",
  );

  const suggestions = useMemo(() => {
    const query = title.trim().toLowerCase();
    if (!query) return [];

    const allActivities = [...oneOffActivities, ...repeatingActivities];
    const matching = allActivities.filter((a) =>
      a.title.toLowerCase().includes(query),
    );

    // Deduplicate by title (case-insensitive), keeping the most recent
    const byTitle = new Map<string, Activity>();
    for (const activity of matching) {
      const key = activity.title.toLowerCase();
      const existing = byTitle.get(key);
      if (!existing || activity.createdAt > existing.createdAt) {
        byTitle.set(key, activity);
      }
    }

    return Array.from(byTitle.values());
  }, [oneOffActivities, repeatingActivities, title]);

  const helperOptions = useMemo(
    () =>
      getHelperOptions([
        ...[...oneOffActivities, ...repeatingActivities].flatMap(
          (a) => a.helpers ?? [],
        ),
        ...helpers,
      ]),
    [oneOffActivities, repeatingActivities, helpers],
  );

  const populateFromActivity = useCallback(
    (activity: Activity) => {
      setTitle(activity.title);
      setDescription(activity.description || "");
      setEnergyCost(activity.energyCost);
      setFactors(activity.factors);
      setReminderTime(activity.reminderTime);
      setFirstStep(activity.firstStep || "");
      setHelpers(activity.helpers ?? []);
      setDefaultZoneId(
        activity.defaultZoneId ||
          activity.repeatConfig?.defaultZoneId ||
          initialContext?.zoneId ||
          undefined,
      );
      if (activity.repeatConfig) {
        setIsRepeating(true);
        setFrequency(activity.repeatConfig.frequency);
        setUnit(activity.repeatConfig.unit);
        setCarryOver(Boolean(activity.repeatConfig.carryOver));
        setNextDueDate(
          activity.repeatConfig.nextDueDate || initialContext?.date || "",
        );
      } else {
        setIsRepeating(false);
        setFrequency(1);
        setUnit("days");
        setCarryOver(false);
        setNextDueDate(initialContext?.date || "");
      }
    },
    [initialContext?.date, initialContext?.zoneId],
  );

  const trimmedFirstStep = firstStep.trim() || undefined;
  const savedHelpers = helpers.length > 0 ? helpers : undefined;
  const savedCarryOver = carryOver || undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || isLoading) return;

    const activityData: Partial<Activity> = {
      title,
      description,
      energyCost,
      factors,
      defaultZoneId,
      reminderTime,
      firstStep: trimmedFirstStep,
      helpers: savedHelpers,
    };

    if (isRepeating) {
      activityData.repeatConfig = {
        ...(initialData?.repeatConfig || {}),
        frequency,
        unit,
        nextDueDate: nextDueDate || undefined,
        defaultZoneId: defaultZoneId || undefined,
        carryOver: savedCarryOver,
      };
    } else {
      activityData.repeatConfig = undefined;
    }

    if (initialData) {
      updateActivity({ ...initialData, ...activityData });
    } else {
      handleCreate(activityData);
      onCreatedWithType?.(isRepeating ? "repeating" : "one-off");
    }

    if (onClose) {
      onClose();
    } else {
      resetForm();
    }
  };

  const handleCreate = (activityData: Partial<Activity>) => {
    const baseData = { ...activityData } as Omit<Activity, "id" | "createdAt">;

    // Check if we are creating a repeating activity
    // We prioritize the explicit repeatConfig.nextDueDate if set (via the form state nextDueDate)
    if (isRepeating && activityData.repeatConfig) {
      const config = activityData.repeatConfig;
      if (!(config.frequency && config.unit)) {
        throw new Error("Repeat config is required for repeating activities");
      }

      const dataWithConfig = {
        ...baseData,
        repeatConfig: {
          ...config,
          nextDueDate: config.nextDueDate,
          defaultZoneId:
            config.defaultZoneId || defaultZoneId || initialContext?.zoneId,
        },
      };
      addActivity(dataWithConfig);
      return;
    }

    // Standard creation
    const newActivity = addActivity(baseData);

    // If we have context (and it's not repeating), plan it immediately!
    // Only plan if we have a specific ZONE. If it's a global "New Activity", just add to pool.
    if (
      newActivity &&
      !isRepeating &&
      initialContext?.date &&
      (initialContext?.zoneId || newActivity.defaultZoneId)
    ) {
      addToPlan(
        newActivity.id,
        initialContext?.zoneId || newActivity.defaultZoneId,
        newActivity,
      );
      onCreated?.();
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setEnergyCost({ physical: 0, social: 0, executive: 0 });
    setFactors({
      initiationDifficulty: 0,
      terminationDifficulty: 0,
      isRestorative: false,
    });
    setReminderTime(undefined);
    setFirstStep("");
    setHelpers([]);
    setIsRepeating(false);
    setFrequency(1);
    setUnit("days");
    setCarryOver(false);
    setNextDueDate("");
    setDefaultZoneId(initialContext?.zoneId);
  };

  return {
    title,
    setTitle,
    description,
    setDescription,
    energyCost,
    setEnergyCost,
    factors,
    setFactors,
    isRepeating,
    setIsRepeating,
    frequency,
    setFrequency,
    unit,
    setUnit,
    nextDueDate,
    carryOver,
    setCarryOver,
    setNextDueDate,
    handleSubmit,
    formId,
    isLoading,
    zones,
    defaultZoneId,
    setDefaultZoneId,
    reminderTime,
    setReminderTime,
    firstStep,
    setFirstStep,
    helpers,
    setHelpers,
    helperOptions,
    suggestions,
    populateFromActivity,
  };
}
