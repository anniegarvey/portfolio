import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateNextDueDate,
  checkIsActivityDue,
  lastDueDateBefore,
} from "./repeatSchedule";
import type { Activity } from "./schema";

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
