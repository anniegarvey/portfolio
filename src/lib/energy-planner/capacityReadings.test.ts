import { describe, expect, test } from "vitest";
import {
  countDaysThatRose,
  getSignalQuestions,
  isRecheckDue,
  RECHECK_AFTER_MINUTES,
  recheckDueAt,
  summariseReadingDays,
} from "./capacityReadings";
import type { CapacityReading } from "./schema";

const reading = (
  at: string,
  capacity: Record<string, number>,
  id = at,
): CapacityReading => ({ id, at, capacity });

describe("getSignalQuestions", () => {
  test("matches the preset types by id", () => {
    for (const id of ["physical", "social", "executive"]) {
      expect(
        getSignalQuestions({ id, label: "x", color: "#000000", isPreset: true })
          .length,
      ).toBeGreaterThan(0);
    }
  });

  test("matches by label when the id doesn't", () => {
    expect(
      getSignalQuestions({
        id: "ef",
        label: "Executive Functioning",
        color: "#000000",
        isPreset: false,
      })[0],
    ).toBe("Can I choose between two options?");
  });

  test("has nothing for a custom type", () => {
    expect(
      getSignalQuestions({
        id: "creative",
        label: "Creative",
        color: "#000000",
        isPreset: false,
      }),
    ).toEqual([]);
  });
});

describe("isRecheckDue", () => {
  const start = reading("2026-12-02T08:00:00.000Z", { physical: 20 });

  test("not due without a starting pace", () => {
    expect(isRecheckDue([], 3, new Date("2026-12-02T12:00:00Z"))).toBe(false);
  });

  test("not due before the delay with nothing completed", () => {
    expect(isRecheckDue([start], 0, new Date("2026-12-02T09:29:00Z"))).toBe(
      false,
    );
  });

  test("due once the delay has passed", () => {
    expect(isRecheckDue([start], 0, new Date("2026-12-02T09:30:00Z"))).toBe(
      true,
    );
  });

  test("due early once an activity is completed", () => {
    expect(isRecheckDue([start], 1, new Date("2026-12-02T08:10:00Z"))).toBe(
      true,
    );
  });

  test("not due after a recheck", () => {
    const later = reading("2026-12-02T10:00:00.000Z", { physical: 50 });
    expect(
      isRecheckDue([start, later], 1, new Date("2026-12-02T12:00:00Z")),
    ).toBe(false);
  });

  test("recheckDueAt adds the delay", () => {
    expect(recheckDueAt(start).getTime() - new Date(start.at).getTime()).toBe(
      RECHECK_AFTER_MINUTES * 60_000,
    );
  });
});

describe("summariseReadingDays", () => {
  test("skips days without readings and sorts newest first", () => {
    const days = summariseReadingDays([
      { date: "2026-12-01", capacityReadings: [reading("a", { x: 1 })] },
      { date: "2026-12-03" },
      { date: "2026-12-02", capacityReadings: [reading("b", { x: 1 })] },
    ]);
    expect(days.map((d) => d.date)).toEqual(["2026-12-02", "2026-12-01"]);
  });

  test("change is latest minus first per type, in time order", () => {
    const [day] = summariseReadingDays([
      {
        date: "2026-12-02",
        capacityReadings: [
          reading("2026-12-02T10:00:00Z", { physical: 50, social: 20 }),
          reading("2026-12-02T08:00:00Z", { physical: 20, executive: 10 }),
        ],
      },
    ]);
    expect(day.readings[0].at).toBe("2026-12-02T08:00:00Z");
    expect(day.change).toEqual({ physical: 30, executive: -10, social: 20 });
  });
});

describe("countDaysThatRose", () => {
  test("counts only rechecked days, and those where something rose", () => {
    const days = summariseReadingDays([
      {
        date: "2026-12-01",
        capacityReadings: [
          reading("1a", { physical: 20 }),
          reading("1b", { physical: 40 }),
        ],
      },
      {
        date: "2026-12-02",
        capacityReadings: [
          reading("2a", { physical: 40 }),
          reading("2b", { physical: 30 }),
        ],
      },
      { date: "2026-12-03", capacityReadings: [reading("3a", { x: 1 })] },
    ]);
    expect(countDaysThatRose(days)).toEqual({ rose: 1, rechecked: 2 });
  });
});
