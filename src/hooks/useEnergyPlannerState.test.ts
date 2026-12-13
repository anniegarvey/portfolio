import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getNextDay, getPreviousDay, getTodayDateString } from "@/lib/date";
import type { Activity } from "@/lib/energy-planner/schema";
import * as storageMock from "@/lib/energy-planner/storage";
import { useEnergyPlannerState } from "./useEnergyPlannerState";

vi.mock("@/lib/energy-planner/storage");

describe("useEnergyPlannerState", () => {
  beforeEach(() => {
    (storageMock as unknown as { __reset: () => void }).__reset();
    localStorage.clear();
  });

  it("initializes with empty activities", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.oneOffActivities).toEqual([]);
  });

  it("initializes with default daily capacity", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.dailyCapacity).toEqual({
      physical: 0,
      social: 0,
      executive: 0,
    });
  });

  it("adds a new activity", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    expect(result.current.oneOffActivities).toHaveLength(1);
    expect(result.current.oneOffActivities[0].title).toBe("Test Activity");
  });

  it("updates an existing activity", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Original Title",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await act(async () => {
      result.current.updateActivity({
        ...result.current.oneOffActivities[0],
        title: "Updated Title",
      });
    });

    expect(result.current.oneOffActivities[0].title).toBe("Updated Title");
    expect(result.current.oneOffActivities[0].id).toBe(activityId);
  });

  it("removes an activity and removes it from day plan", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(true);

    await act(async () => {
      await result.current.removeActivity(activityId);
    });

    expect(result.current.oneOffActivities).toHaveLength(0);
    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(false);
  });

  it("updates daily capacity", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.setDailyCapacity({
        physical: 70,
        social: 80,
        executive: 90,
      });
    });

    expect(result.current.dailyCapacity).toEqual({
      physical: 70,
      social: 80,
      executive: 90,
    });
  });

  it("adds activity to day plan", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(true);
  });

  it("removes activity from day plan", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    // Get the instance ID to use for removeFromPlan
    const instanceId = result.current.dayPlan.plannedInstances.find(
      (i) => i.sourceActivityId === activityId,
    )?.id;
    if (!instanceId) throw new Error("Instance not found");

    await act(async () => {
      await result.current.removeFromPlan(instanceId);
    });

    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(false);
  }, 5000);

  it("toggles activity completion", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    const instanceId = result.current.dayPlan.plannedInstances.find(
      (i) => i.sourceActivityId === activityId,
    )?.id;
    if (!instanceId) throw new Error("Instance not found");

    await act(async () => {
      result.current.toggleActivityCompletion(instanceId);
    });

    expect(
      result.current.dayPlan.plannedInstances.find((i) => i.id === instanceId)
        ?.completed,
    ).toBe(true);

    await act(async () => {
      result.current.toggleActivityCompletion(instanceId);
    });

    expect(
      result.current.dayPlan.plannedInstances.find((i) => i.id === instanceId)
        ?.completed,
    ).toBe(false);
  }, 5000);

  it("calculates energy usage and warns when capacity exceeded", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.setDailyCapacity({
        physical: 5,
        social: 5,
        executive: 5,
      });

      result.current.addActivity({
        title: "Heavy Activity",
        description: "",
        energyCost: { physical: 10, social: 10, executive: 10 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    expect(result.current.energyUsage).toEqual({
      physical: 10,
      social: 10,
      executive: 10,
    });

    expect(result.current.capacityWarnings).toContain("Physical");
    expect(result.current.capacityWarnings).toContain("Social");
    expect(result.current.capacityWarnings).toContain("Executive");
  });

  it("should make activity available again when unplanned from current day", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Test Activity",
        description: "",
        energyCost: { physical: 10, social: 20, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await waitFor(async () => {
      const stored = await storageMock.fetchActivities();
      expect(stored).toHaveLength(1);
    });

    await act(async () => {
      result.current.addToPlan(activityId);
    });

    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(true);

    // Get instanceId before unplanning
    const instanceId = result.current.dayPlan.plannedInstances.find(
      (i) => i.sourceActivityId === activityId,
    )?.id;
    if (!instanceId) throw new Error("Instance not found");

    await act(async () => {
      await result.current.moveActivityToUnplanned(
        instanceId,
        result.current.currentDate,
      );
    });

    await waitFor(() => {
      expect(
        result.current.availableActivities.some((a) => a.id === activityId),
      ).toBe(true);
    });
    expect(
      result.current.dayPlan.plannedInstances.some(
        (i) => i.sourceActivityId === activityId,
      ),
    ).toBe(false);
  }, 10000);

  it("removes available activity directly from state", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "Available Activity",
        description: "",
        energyCost: { physical: 10, social: 10, executive: 10 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;
    expect(result.current.oneOffActivities).toHaveLength(1);

    await act(async () => {
      await result.current.removeActivity(activityId);
    });

    expect(result.current.oneOffActivities).toHaveLength(0);
  });

  it("handles moving unplanned activity from date with no plan gracefully", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await act(async () => {
      await result.current.moveActivityToUnplanned(
        "nonexistent-instance",
        "2099-01-01",
      );
    });

    expect(result.current.oneOffActivities).toHaveLength(0);
  });

  it("returns empty capacityWarnings when within limits", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.setDailyCapacity({
        physical: 50,
        social: 50,
        executive: 50,
      });
    });

    await act(async () => {
      result.current.addActivity({
        title: "Small Activity",
        description: "",
        energyCost: { physical: 10, social: 10, executive: 10 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;
    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    expect(result.current.capacityWarnings).toEqual([]);
  });

  it("removes projected repeating activity from today when nextDueDate is changed to a future date", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const today = result.current.currentDate;

    await act(async () => {
      result.current.addActivity({
        title: "Daily Standup",
        description: "",
        energyCost: { physical: 5, social: 10, executive: 5 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
        repeatConfig: {
          frequency: 1,
          unit: "days",
          nextDueDate: today,
        },
      });
    });

    // The repeating activity should be projected on today's plan
    await waitFor(() => {
      const projected = result.current.dayPlan.plannedInstances.find(
        (i) =>
          i.sourceActivityId ===
          result.current.repeatingActivities.find(
            (a) => a.title === "Daily Standup",
          )?.id,
      );
      expect(projected).toBeDefined();
    });

    const standupActivity = result.current.repeatingActivities.find(
      (a) => a.title === "Daily Standup",
    );
    if (!standupActivity) throw new Error("Standup activity not found");

    // Now edit the activity to change nextDueDate to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

    await act(async () => {
      result.current.updateActivity({
        ...standupActivity,
        repeatConfig: {
          frequency: 1,
          unit: "days",
          nextDueDate: tomorrowStr,
        },
      });
    });

    // The activity should no longer appear in today's plan
    await waitFor(() => {
      const remaining = result.current.dayPlan.plannedInstances.find(
        (i) => i.sourceActivityId === standupActivity.id,
      );
      expect(remaining).toBeUndefined();
    });

    const updatedRepeating = result.current.repeatingActivities.find(
      (a) => a.title === "Daily Standup",
    );
    expect(updatedRepeating).toBeDefined();
    expect(updatedRepeating?.repeatConfig?.nextDueDate).toBe(tomorrowStr);

    await act(async () => {
      result.current.navigateToDate(tomorrowStr);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.currentDate).toBe(tomorrowStr);
    });

    const tomorrowInstance = result.current.dayPlan.plannedInstances.find(
      (i) => i.sourceActivityId === standupActivity.id,
    );
    expect(tomorrowInstance).toBeDefined();
  }, 10000);

  it("moves activity instance to a specific date", async () => {
    const { result } = renderHook(() => useEnergyPlannerState());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.addActivity({
        title: "To Be Moved",
        description: "",
        energyCost: { physical: 10, social: 10, executive: 10 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
      });
    });

    const activityId = result.current.oneOffActivities[0].id;

    await act(async () => {
      await result.current.addToPlan(activityId);
    });

    const instanceId = result.current.dayPlan.plannedInstances.find(
      (i) => i.sourceActivityId === activityId,
    )?.id;
    if (!instanceId) throw new Error("Instance not found");

    expect(
      result.current.dayPlan.plannedInstances.some((i) => i.id === instanceId),
    ).toBe(true);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];

    await act(async () => {
      await result.current.moveActivityToDate(instanceId, tomorrowStr);
    });

    expect(
      result.current.dayPlan.plannedInstances.some((i) => i.id === instanceId),
    ).toBe(false);

    await act(async () => {
      result.current.navigateToDate(tomorrowStr);
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.currentDate).toBe(tomorrowStr);
    });

    await waitFor(() => {
      const movedInstance = result.current.dayPlan.plannedInstances.find(
        (i) => i.sourceActivityId === activityId,
      );
      expect(movedInstance).toBeDefined();
    });
  });

  describe("a missed repeat that carries over", () => {
    const yesterday = getPreviousDay(getTodayDateString());
    const nextWeek = (() => {
      let d = yesterday;
      for (let i = 0; i < 7; i++) d = getNextDay(d);
      return d;
    })();

    async function seedMissed() {
      // Weekly, due yesterday and not done
      const activity: Activity = {
        id: "33333333-3333-4333-8333-333333333333",
        title: "Water plants",
        energyCost: { physical: 2, social: 0, executive: 1 },
        factors: {
          initiationDifficulty: 1,
          terminationDifficulty: 1,
          isRestorative: false,
        },
        createdAt: new Date(),
        repeatConfig: {
          frequency: 1,
          unit: "weeks",
          nextDueDate: yesterday,
          carryOver: true,
        },
      };
      await storageMock.storeActivities([activity]);
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.uncompletedActivities).toHaveLength(1);
      });
      return result;
    }

    it("shows under uncompleted activities from the day it was due", async () => {
      const result = await seedMissed();
      expect(result.current.uncompletedActivities[0]).toMatchObject({
        fromDate: yesterday,
        carriedOver: true,
      });
    });

    it("completing it late keeps the original schedule", async () => {
      const result = await seedMissed();
      const { instanceId, fromDate } = result.current.uncompletedActivities[0];

      await act(async () => {
        await result.current.markActivityCompleteOnDate(instanceId, fromDate);
      });

      await waitFor(() =>
        expect(result.current.uncompletedActivities).toHaveLength(0),
      );
      const [plants] = result.current.repeatingActivities;
      expect(plants.repeatConfig?.nextDueDate).toBe(nextWeek);
      expect(plants.putOffDates).toBeUndefined();
    });

    it("moving it to today plans it today and records the put-off day", async () => {
      const result = await seedMissed();
      const { instanceId, fromDate } = result.current.uncompletedActivities[0];

      await act(async () => {
        await result.current.moveActivityToToday(instanceId, fromDate);
      });

      await waitFor(() => {
        expect(result.current.uncompletedActivities).toHaveLength(0);
        expect(result.current.dayPlan.plannedInstances).toHaveLength(1);
      });
      const [plants] = result.current.repeatingActivities;
      expect(plants.repeatConfig?.nextDueDate).toBe(nextWeek);
      expect(plants.putOffDates).toEqual([yesterday]);
    });

    it("skipping it drops it until it is next due", async () => {
      const result = await seedMissed();
      const { instanceId, fromDate } = result.current.uncompletedActivities[0];

      await act(async () => {
        await result.current.moveActivityToUnplanned(instanceId, fromDate);
      });

      await waitFor(() =>
        expect(result.current.uncompletedActivities).toHaveLength(0),
      );
      expect(result.current.dayPlan.plannedInstances).toHaveLength(0);
      const [plants] = result.current.repeatingActivities;
      expect(plants.repeatConfig?.nextDueDate).toBe(nextWeek);
      expect(plants.putOffDates).toEqual([yesterday]);
    });
  });

  describe("moving a repeating activity and shifting its schedule", () => {
    const factors = {
      initiationDifficulty: 1,
      terminationDifficulty: 1,
      isRestorative: false,
    };

    async function seedWeekly() {
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      const today = result.current.currentDate;
      await act(async () => {
        result.current.addActivity({
          title: "Water plants",
          energyCost: { physical: 2, social: 0, executive: 1 },
          factors,
          repeatConfig: { frequency: 1, unit: "weeks", nextDueDate: today },
        });
      });
      await waitFor(() =>
        expect(result.current.dayPlan.plannedInstances).toHaveLength(1),
      );
      return { result, today };
    }

    it("keeps the schedule when moved without shifting", async () => {
      const { result, today } = await seedWeekly();
      const instanceId = result.current.dayPlan.plannedInstances[0].id;

      await act(async () => {
        await result.current.moveActivityToDate(instanceId, getNextDay(today));
      });

      const [plants] = result.current.repeatingActivities;
      expect(plants.repeatConfig?.nextDueDate).toBe(today);
    });

    it("restarts the schedule from the new day when shifting later repeats", async () => {
      const { result, today } = await seedWeekly();
      const instanceId = result.current.dayPlan.plannedInstances[0].id;
      const dayAfter = getNextDay(getNextDay(today));

      await act(async () => {
        await result.current.moveActivityToDate(instanceId, dayAfter, {
          shiftLaterRepeats: true,
        });
      });

      const [plants] = result.current.repeatingActivities;
      expect(plants.repeatConfig?.nextDueDate).toBe(dayAfter);
      expect(plants.putOffDates).toEqual([today]);
      expect(result.current.dayPlan.plannedInstances).toHaveLength(0);

      await act(async () => {
        result.current.navigateToDate(dayAfter);
      });
      await waitFor(() => {
        expect(result.current.currentDate).toBe(dayAfter);
        expect(result.current.isLoading).toBe(false);
      });
      // One card on the new day: the moved one, not a second projection
      await waitFor(() =>
        expect(result.current.dayPlan.plannedInstances).toHaveLength(1),
      );
    });
  });

  describe("putting activities off", () => {
    const factors = {
      initiationDifficulty: 1,
      terminationDifficulty: 1,
      isRestorative: false,
    };
    const yesterday = getPreviousDay(getTodayDateString());

    async function seedLeftUndone() {
      const activity: Activity = {
        id: "11111111-1111-4111-8111-111111111111",
        title: "Tax return",
        energyCost: { physical: 1, social: 0, executive: 5 },
        factors,
        createdAt: new Date(),
      };
      await storageMock.storeActivities([activity]);
      await storageMock.storeDayPlan(yesterday, {
        date: yesterday,
        plannedInstances: [
          {
            id: "22222222-2222-4222-8222-222222222222",
            sourceActivityId: activity.id,
            completed: false,
          },
        ],
        dailyCapacity: { physical: 10, social: 10, executive: 10 },
      });
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.uncompletedActivities).toHaveLength(1);
      });
      return result;
    }

    it("records the day when an activity is moved to a later day", async () => {
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      await act(async () => {
        result.current.addActivity({
          title: "Call the bank",
          energyCost: { physical: 0, social: 5, executive: 5 },
          factors,
        });
      });
      const activityId = result.current.oneOffActivities[0].id;
      await act(async () => result.current.addToPlan(activityId));
      const instanceId = result.current.dayPlan.plannedInstances[0].id;
      const today = result.current.currentDate;

      await act(async () => {
        await result.current.moveActivityToDate(instanceId, getNextDay(today));
      });

      expect(result.current.oneOffActivities[0].putOffDates).toEqual([today]);
    });

    it("records a skip without undoing the new due date", async () => {
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      const today = result.current.currentDate;
      await act(async () => {
        result.current.addActivity({
          title: "Stretch",
          energyCost: { physical: 3, social: 0, executive: 1 },
          factors,
          repeatConfig: { frequency: 1, unit: "days", nextDueDate: today },
        });
      });
      await waitFor(() =>
        expect(result.current.dayPlan.plannedInstances).toHaveLength(1),
      );

      await act(async () => {
        result.current.skipActivity(
          result.current.dayPlan.plannedInstances[0].id,
        );
      });

      const [stretch] = result.current.repeatingActivities;
      expect(stretch.putOffDates).toEqual([today]);
      expect(stretch.repeatConfig?.nextDueDate).toBe(getNextDay(today));
    });

    it("records the past day when a left-undone activity is brought to today", async () => {
      const result = await seedLeftUndone();
      const { instanceId, fromDate } = result.current.uncompletedActivities[0];

      await act(async () => {
        await result.current.moveActivityToToday(instanceId, fromDate);
      });

      expect(result.current.oneOffActivities[0].putOffDates).toEqual([
        yesterday,
      ]);
    });

    it("records the past day when a left-undone activity is unplanned", async () => {
      const result = await seedLeftUndone();
      const { instanceId, fromDate } = result.current.uncompletedActivities[0];

      await act(async () => {
        await result.current.moveActivityToUnplanned(instanceId, fromDate);
      });

      await waitFor(() =>
        expect(result.current.oneOffActivities[0].putOffDates).toEqual([
          yesterday,
        ]),
      );
    });

    it("judges hard to start with the saved threshold", async () => {
      const { result } = renderHook(() => useEnergyPlannerState());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      const activity = {
        id: "33333333-3333-4333-8333-333333333333",
        title: "Dentist",
        energyCost: {},
        factors,
        createdAt: new Date(),
        putOffDates: [yesterday, result.current.currentDate],
      } as Activity;

      expect(result.current.isHardToStart(activity)).toBe(false);
      act(() =>
        result.current.setHardToStartSettings({ windowDays: 60, threshold: 2 }),
      );
      expect(result.current.hardToStartSettings.threshold).toBe(2);
      expect(result.current.isHardToStart(activity)).toBe(true);
    });
  });
});
