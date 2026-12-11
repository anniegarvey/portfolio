import { describe, expect, it } from "vitest";
import { buildEnergyHistory, tallyReasons } from "./energyHistory";
import type { Activity, DayPlan } from "./schema";

const activity = (id: string, energyCost: Record<string, number>) =>
  ({ id, energyCost }) as Activity;

const plan = (date: string, extra: Partial<DayPlan> = {}): DayPlan => ({
  date,
  plannedInstances: [],
  dailyCapacity: { physical: 0, social: 0 },
  ...extra,
});

const reading = (
  at: string,
  capacity: Record<string, number>,
  changedBy?: string[],
) => ({ id: at, at, capacity, changedBy });

describe("buildEnergyHistory", () => {
  it("covers the days up to today, oldest first, with gaps for days with no input", () => {
    const history = buildEnergyHistory(
      [
        plan("2026-12-10", {
          capacityReadings: [reading("2026-12-10T08:00:00Z", { physical: 30 })],
        }),
        plan("2026-12-09"), // stored but nothing entered
      ],
      [],
      "2026-12-11",
      3,
    );
    expect(history.map((h) => h.date)).toEqual([
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
    ]);
    expect(history[0].day).toBeNull();
    expect(history[1].day?.readings).toHaveLength(1);
    expect(history[2].day).toBeNull();
  });

  it("keeps every reading in time order", () => {
    const [{ day }] = buildEnergyHistory(
      [
        plan("2026-12-11", {
          capacityReadings: [
            reading("2026-12-11T13:00:00Z", { physical: 60 }, ["Rested"]),
            reading("2026-12-11T08:00:00Z", { physical: 30 }),
            reading("2026-12-11T10:00:00Z", { physical: 45 }),
          ],
        }),
      ],
      [],
      "2026-12-11",
      1,
    );
    expect(day?.readings.map((r) => r.capacity.physical)).toEqual([30, 45, 60]);
    expect(day?.readings[2].changedBy).toEqual(["Rested"]);
  });

  it("counts only activities marked done towards energy used", () => {
    const [{ day }] = buildEnergyHistory(
      [
        plan("2026-12-11", {
          plannedInstances: [
            { id: "1", sourceActivityId: "a", completed: true },
            { id: "2", sourceActivityId: "b", completed: true },
            { id: "3", sourceActivityId: "c", completed: false },
            { id: "4", sourceActivityId: "gone", completed: true },
          ],
        }),
      ],
      [
        activity("a", { physical: 10, social: 5 }),
        activity("b", { physical: 15 }),
        activity("c", { physical: 50 }),
      ],
      "2026-12-11",
      1,
    );
    expect(day?.used).toEqual({ physical: 25, social: 5 });
    expect(day?.readings).toEqual([]);
  });

  it("uses a capacity set before readings were kept as the day's one reading", () => {
    const history = buildEnergyHistory(
      [
        plan("2026-12-11", { dailyCapacity: { physical: 40, social: 0 } }),
        plan("2026-12-10", { dailyCapacity: { physical: 0, social: 0 } }),
      ],
      [],
      "2026-12-11",
      2,
    );
    expect(history[1].day?.readings).toEqual([
      { at: null, capacity: { physical: 40, social: 0 } },
    ]);
    expect(history[0].day).toBeNull();
  });
});

describe("tallyReasons", () => {
  it("averages each reason's shift from the reading before, preset reasons first", () => {
    const history = buildEnergyHistory(
      [
        plan("2026-12-11", {
          capacityReadings: [
            reading("2026-12-11T08:00:00Z", { physical: 20, social: 40 }),
            reading("2026-12-11T10:00:00Z", { physical: 40, social: 40 }, [
              "Coffee or food",
              "Walked the dog",
            ]),
            reading("2026-12-11T15:00:00Z", { physical: 30, social: 20 }, [
              "Something draining",
            ]),
          ],
        }),
        plan("2026-12-10", {
          capacityReadings: [
            reading("2026-12-10T08:00:00Z", { physical: 30 }),
            reading("2026-12-10T09:00:00Z", { physical: 41, social: 5 }, [
              "Coffee or food",
            ]),
          ],
        }),
      ],
      [],
      "2026-12-11",
      2,
    );
    expect(tallyReasons(history)).toEqual([
      {
        reason: "Coffee or food",
        count: 2,
        averageShift: { physical: 16, social: 3 },
      },
      {
        reason: "Something draining",
        count: 1,
        averageShift: { physical: -10, social: -20 },
      },
      {
        reason: "Walked the dog",
        count: 1,
        averageShift: { physical: 20, social: 0 },
      },
    ]);
  });

  it("is empty when no recheck named a reason", () => {
    expect(tallyReasons(buildEnergyHistory([], [], "2026-12-11", 3))).toEqual(
      [],
    );
  });
});
