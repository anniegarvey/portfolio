import { afterEach, describe, expect, it, vi } from "vitest";
import {
  advanceSchedule,
  calculateNextDueDate,
  checkIsActivityDue,
  lastDueDateBefore,
  restartSchedule,
} from "./repeatSchedule";
import type { Activity, RepeatConfig } from "./schema";

const baseActivity = (overrides: Partial<Activity> = {}): Activity => ({
  id: "act-1",
  title: "Test",
  createdAt: new Date(),
  energyCost: { physical: 0, social: 0, executive: 0 },
  ...overrides,
});

describe("checkIsActivityDue", () => {
  it("returns false when activity has no repeatConfig", () => {
    expect(checkIsActivityDue(baseActivity(), "2026-01-15")).toBe(false);
  });

  it("returns false when nextDueDate is missing", () => {
    const activity = baseActivity({
      repeatConfig: { frequency: 1, unit: "days", nextDueDate: undefined },
    });
    expect(checkIsActivityDue(activity, "2026-01-15")).toBe(false);
  });

  it("returns false when target date is before nextDueDate", () => {
    const activity = baseActivity({
      repeatConfig: { frequency: 1, unit: "days", nextDueDate: "2026-01-20" },
    });
    expect(checkIsActivityDue(activity, "2026-01-15")).toBe(false);
  });

  describe("days", () => {
    it("returns true on the due date itself", () => {
      const activity = baseActivity({
        repeatConfig: { frequency: 1, unit: "days", nextDueDate: "2026-01-15" },
      });
      expect(checkIsActivityDue(activity, "2026-01-15")).toBe(true);
    });

    it("returns true on a subsequent due date", () => {
      const activity = baseActivity({
        repeatConfig: { frequency: 3, unit: "days", nextDueDate: "2026-01-01" },
      });
      expect(checkIsActivityDue(activity, "2026-01-07")).toBe(true);
    });

    it("returns false on a non-due date", () => {
      const activity = baseActivity({
        repeatConfig: { frequency: 3, unit: "days", nextDueDate: "2026-01-01" },
      });
      expect(checkIsActivityDue(activity, "2026-01-03")).toBe(false);
    });
  });

  describe("weeks", () => {
    it("returns true exactly one week later", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "weeks",
          nextDueDate: "2026-01-01",
        },
      });
      expect(checkIsActivityDue(activity, "2026-01-08")).toBe(true);
    });

    it("returns false on a non-week multiple", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "weeks",
          nextDueDate: "2026-01-01",
        },
      });
      expect(checkIsActivityDue(activity, "2026-01-09")).toBe(false);
    });
  });

  describe("months", () => {
    it("returns true one month later on same day", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "months",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2026-02-15")).toBe(true);
    });

    it("returns false on same month but different day", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "months",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2026-02-16")).toBe(false);
    });

    it("returns false when month count is not a multiple of frequency", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 3,
          unit: "months",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2026-02-15")).toBe(false);
    });
  });

  describe("years", () => {
    it("returns true exactly one year later", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "years",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2027-01-15")).toBe(true);
    });

    it("returns false on same year/month but different day", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "years",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2027-01-16")).toBe(false);
    });

    it("returns false on same year/day but different month", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 1,
          unit: "years",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2027-02-15")).toBe(false);
    });

    it("returns false when year count is not a multiple of frequency", () => {
      const activity = baseActivity({
        repeatConfig: {
          frequency: 2,
          unit: "years",
          nextDueDate: "2026-01-15",
        },
      });
      expect(checkIsActivityDue(activity, "2027-01-15")).toBe(false);
    });
  });
});

describe("calculateNextDueDate", () => {
  it("returns undefined when config is missing", () => {
    expect(calculateNextDueDate("2026-01-15", undefined)).toBeUndefined();
  });

  it("returns undefined when currentDueDate is missing", () => {
    expect(
      calculateNextDueDate(undefined, { frequency: 1, unit: "days" }),
    ).toBeUndefined();
  });

  it("advances by days", () => {
    expect(
      calculateNextDueDate("2026-01-15", { frequency: 3, unit: "days" }),
    ).toBe("2026-01-18");
  });

  it("advances by weeks", () => {
    expect(
      calculateNextDueDate("2026-01-15", { frequency: 2, unit: "weeks" }),
    ).toBe("2026-01-29");
  });

  it("advances by months", () => {
    expect(
      calculateNextDueDate("2026-01-15", { frequency: 1, unit: "months" }),
    ).toBe("2026-02-15");
  });

  it("advances by years", () => {
    expect(
      calculateNextDueDate("2026-01-15", { frequency: 1, unit: "years" }),
    ).toBe("2027-01-15");
  });
});

describe("lastDueDateBefore", () => {
  const weekly = (nextDueDate?: string) =>
    baseActivity({
      repeatConfig: { frequency: 1, unit: "weeks", nextDueDate },
    });

  it("is undefined for a one-off or a repeat with no due date", () => {
    expect(lastDueDateBefore(baseActivity(), "2026-01-15")).toBeUndefined();
    expect(lastDueDateBefore(weekly(), "2026-01-15")).toBeUndefined();
  });

  it("is undefined when the first due date is today or later", () => {
    expect(
      lastDueDateBefore(weekly("2026-01-15"), "2026-01-15"),
    ).toBeUndefined();
    expect(
      lastDueDateBefore(weekly("2026-01-20"), "2026-01-15"),
    ).toBeUndefined();
  });

  it("is the due date itself when that is the only one before today", () => {
    expect(lastDueDateBefore(weekly("2026-01-12"), "2026-01-15")).toBe(
      "2026-01-12",
    );
  });

  it("is the latest scheduled day before today", () => {
    expect(lastDueDateBefore(weekly("2025-12-29"), "2026-01-15")).toBe(
      "2026-01-12",
    );
    // A day before the next one falls due
    expect(lastDueDateBefore(weekly("2025-12-29"), "2026-01-19")).toBe(
      "2026-01-12",
    );
  });
});

describe("in any time zone", () => {
  afterEach(() => vi.unstubAllEnvs());

  const firsts = Array.from(
    { length: 12 },
    (_, month) => `2027-${String(month + 1).padStart(2, "0")}-01`,
  );

  it.each([
    "America/Los_Angeles",
    "America/New_York",
    "Europe/London",
    "Asia/Tokyo",
    "Pacific/Auckland",
  ])("is due on the 1st of every month in %s", (timeZone) => {
    vi.stubEnv("TZ", timeZone);
    const activity = baseActivity({
      repeatConfig: { frequency: 1, unit: "months", nextDueDate: "2027-01-01" },
    });
    expect(firsts.filter((date) => checkIsActivityDue(activity, date))).toEqual(
      firsts,
    );
    expect(checkIsActivityDue(activity, "2027-02-28")).toBe(false);
    expect(checkIsActivityDue(activity, "2027-03-02")).toBe(false);
  });

  it("is due every year on 1 March, leap year or not", () => {
    vi.stubEnv("TZ", "America/New_York");
    const activity = baseActivity({
      repeatConfig: { frequency: 1, unit: "years", nextDueDate: "2027-03-01" },
    });
    expect(checkIsActivityDue(activity, "2028-03-01")).toBe(true);
  });
});

describe("at the end of the month", () => {
  const monthly = (
    nextDueDate: string,
    overrides: Partial<RepeatConfig> = {},
  ): RepeatConfig => ({
    frequency: 1,
    unit: "months",
    nextDueDate,
    ...overrides,
  });

  function daysDue(config: RepeatConfig, from: string, to: string): string[] {
    const activity = baseActivity({ repeatConfig: config });
    const days: string[] = [];
    const day = new Date(from);
    while (day.toISOString().slice(0, 10) <= to) {
      const date = day.toISOString().slice(0, 10);
      if (checkIsActivityDue(activity, date)) days.push(date);
      day.setUTCDate(day.getUTCDate() + 1);
    }
    return days;
  }

  // Settles each due day in turn, as completing every repeat does
  function advanceTimes(start: RepeatConfig, times: number): RepeatConfig[] {
    const steps: RepeatConfig[] = [];
    let config = start;
    for (let i = 0; i < times; i++) {
      config = advanceSchedule(config, config.nextDueDate);
      steps.push(config);
    }
    return steps;
  }

  it("falls on the last day of shorter months when left alone", () => {
    expect(daysDue(monthly("2027-01-31"), "2027-01-01", "2027-05-31")).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
    ]);
  });

  it("goes back to the 31st after a shorter month is completed", () => {
    expect(
      advanceTimes(monthly("2027-01-31"), 4).map((c) => c.nextDueDate),
    ).toEqual(["2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31"]);
  });

  it("only remembers the day while the due date can't show it", () => {
    expect(
      advanceTimes(monthly("2027-01-31"), 2).map((c) => c.dayOfMonth),
    ).toEqual([31, undefined]);
  });

  it("is due on the same days whether or not repeats are completed", () => {
    const [february] = advanceTimes(monthly("2027-01-31"), 1);
    expect(daysDue(february, "2027-02-01", "2027-05-31")).toEqual([
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
    ]);
  });

  it("keeps the 29th and 30th apart from the last day", () => {
    expect(
      advanceTimes(monthly("2027-01-30"), 3).map((c) => c.nextDueDate),
    ).toEqual(["2027-02-28", "2027-03-30", "2027-04-30"]);
    // 2028 is a leap year
    expect(
      advanceTimes(monthly("2028-01-29"), 2).map((c) => c.nextDueDate),
    ).toEqual(["2028-02-29", "2028-03-29"]);
  });

  it("stays on the 28th for a repeat that starts there", () => {
    expect(
      advanceTimes(monthly("2027-02-28"), 2).map((c) => c.nextDueDate),
    ).toEqual(["2027-03-28", "2027-04-28"]);
  });

  it("goes back to the 31st when a later repeat is skipped", () => {
    // Nothing has been completed since January, and February's is skipped
    expect(
      advanceSchedule(monthly("2027-01-31"), "2027-02-28").nextDueDate,
    ).toBe("2027-03-31");
  });

  it("ignores a remembered day once the due date is moved off month end", () => {
    const moved = monthly("2027-02-15", { dayOfMonth: 31 });
    expect(daysDue(moved, "2027-02-01", "2027-03-31")).toEqual([
      "2027-02-15",
      "2027-03-15",
    ]);
    const next = advanceSchedule(moved, "2027-02-15");
    expect(next.nextDueDate).toBe("2027-03-15");
    expect(next.dayOfMonth).toBeUndefined();
  });

  it("forgets the 31st when restarted from a new date", () => {
    const held = monthly("2027-02-28", { dayOfMonth: 31 });
    expect(restartSchedule(held, "2027-02-28")).toEqual(held);
    expect(restartSchedule(held, "2027-04-30")).toEqual(monthly("2027-04-30"));
  });

  it("crosses the year end and longer gaps", () => {
    expect(
      advanceTimes(monthly("2026-12-31", { frequency: 2 }), 2).map(
        (c) => c.nextDueDate,
      ),
    ).toEqual(["2027-02-28", "2027-04-30"]);
  });

  it("puts a yearly 29 February on the 28th outside leap years", () => {
    const yearly = monthly("2028-02-29", { unit: "years" });
    expect(advanceTimes(yearly, 4).map((c) => c.nextDueDate)).toEqual([
      "2029-02-28",
      "2030-02-28",
      "2031-02-28",
      "2032-02-29",
    ]);
    expect(daysDue(yearly, "2029-02-01", "2029-03-31")).toEqual(["2029-02-28"]);
  });

  it("finds the last missed day at month end", () => {
    const activity = baseActivity({ repeatConfig: monthly("2027-01-31") });
    expect(lastDueDateBefore(activity, "2027-03-05")).toBe("2027-02-28");
    expect(lastDueDateBefore(activity, "2027-05-01")).toBe("2027-04-30");
  });

  it("leaves a schedule with no due date without one", () => {
    expect(
      advanceSchedule({ frequency: 1, unit: "months" }, undefined).nextDueDate,
    ).toBeUndefined();
  });
});
