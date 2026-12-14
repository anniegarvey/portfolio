import { beforeEach, describe, expect, it } from "vitest";
import {
  hideTipToday,
  isTipHiddenToday,
  TIPS,
  TIPS_FROM_VISIT,
  tipForVisit,
} from "./tips";

describe("tipForVisit", () => {
  it("waits until the second visit, after the welcome screens", () => {
    expect(tipForVisit(TIPS_FROM_VISIT - 1)).toBeNull();
    expect(tipForVisit(TIPS_FROM_VISIT)).toBe(TIPS[0]);
  });

  it("moves on one tip each visit and wraps round", () => {
    expect(tipForVisit(TIPS_FROM_VISIT + 1)).toBe(TIPS[1]);
    expect(tipForVisit(TIPS_FROM_VISIT + TIPS.length)).toBe(TIPS[0]);
  });

  it("can skip ahead", () => {
    expect(tipForVisit(TIPS_FROM_VISIT, 2)).toBe(TIPS[2]);
  });
});

describe("hiding a tip", () => {
  beforeEach(() => localStorage.clear());

  it("lasts for the rest of the day", () => {
    expect(isTipHiddenToday("2026-12-14")).toBe(false);
    hideTipToday("2026-12-14");
    expect(isTipHiddenToday("2026-12-14")).toBe(true);
    expect(isTipHiddenToday("2026-12-15")).toBe(false);
  });
});
