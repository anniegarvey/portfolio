import { describe, expect, it } from "vitest";
import { DEFAULT_SLIDER_START, parseSliderStart } from "./preferences";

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
