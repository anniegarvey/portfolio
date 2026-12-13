import { describe, expect, it } from "vitest";
import { shouldShowIntro } from "./intro";

const NEW = { seen: false, replay: false, activityCount: 0, readingCount: 0 };

describe("shouldShowIntro", () => {
  it("shows to someone new", () => {
    expect(shouldShowIntro(NEW)).toBe(true);
  });

  it.each([
    ["once seen", { seen: true }],
    ["with activities already", { activityCount: 1 }],
    ["with an energy reading already", { readingCount: 1 }],
  ])("stays hidden %s", (_, change) => {
    expect(shouldShowIntro({ ...NEW, ...change })).toBe(false);
  });

  it("shows again when asked, even once seen", () => {
    expect(
      shouldShowIntro({ ...NEW, seen: true, activityCount: 4, replay: true }),
    ).toBe(true);
  });
});
