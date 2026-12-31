import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { withinDailyLimit } from "./dailyLimit";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("allows the limit, warns once, and starts again the next day", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const uses = () => [1, 2, 3, 4].map(() => withinDailyLimit("a", 2));

  expect(uses()).toEqual([true, true, false, false]);
  expect(warn).toHaveBeenCalledExactlyOnceWith("Daily limit reached: a");
  // Each name has its own count.
  expect(withinDailyLimit("b", 1)).toBe(true);

  vi.setSystemTime(new Date("2026-12-31T00:00:00Z"));
  expect(uses()).toEqual([true, true, false, false]);
});
