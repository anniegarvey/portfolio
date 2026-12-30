import { describe, expect, it } from "vitest";
import {
  DEFAULT_SLIDER_START,
  FINISHED_LOOK_KEY,
  loadPlannerSettings,
  parseFinishedLook,
  parseSliderStart,
} from "./preferences";

describe("parseSliderStart", () => {
  it("accepts the offered starting points", () => {
    expect(parseSliderStart("0")).toBe(0);
    expect(parseSliderStart("25")).toBe(25);
    expect(parseSliderStart("50")).toBe(50);
  });

  it("falls back to 0 for anything else", () => {
    expect(DEFAULT_SLIDER_START).toBe(0);
    expect(parseSliderStart("70")).toBe(0);
    expect(parseSliderStart("nonsense")).toBe(0);
  });
});

describe("parseFinishedLook", () => {
  it("accepts the offered looks", () => {
    expect(parseFinishedLook("flower")).toBe("flower");
    expect(parseFinishedLook("paint")).toBe("paint");
    expect(parseFinishedLook("plain")).toBe("plain");
  });

  it("falls back to the flower for anything else", () => {
    expect(parseFinishedLook("nonsense")).toBe("flower");
  });

  it("is carried by backups", () => {
    localStorage.setItem(FINISHED_LOOK_KEY, "paint");
    expect(loadPlannerSettings()).toEqual({ [FINISHED_LOOK_KEY]: "paint" });
    localStorage.clear();
  });
});
