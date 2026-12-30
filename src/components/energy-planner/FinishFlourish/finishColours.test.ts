import { describe, expect, it } from "vitest";
import { finishColours, flowerKind } from "./finishColours";

const types = [
  { id: "physical", label: "Physical", color: "#14b8a6", isPreset: true },
  { id: "social", label: "Social", color: "#f43f5e", isPreset: true },
  { id: "executive", label: "Executive", color: "#f97316", isPreset: true },
];

describe("finishColours", () => {
  it("puts the energy the activity takes most of first", () => {
    expect(
      finishColours({ physical: 5, social: 0, executive: 15 }, types),
    ).toEqual(["#f97316", "#14b8a6"]);
  });

  it("keeps the planner's order when two cost the same", () => {
    expect(finishColours({ executive: 10, physical: 10 }, types)).toEqual([
      "#14b8a6",
      "#f97316",
    ]);
  });

  it("uses the site's colour when nothing has a cost", () => {
    expect(finishColours({ physical: 0 }, types)).toEqual([
      "var(--color-primary-400)",
    ]);
  });
});

describe("flowerKind", () => {
  it("is always the same for the same activity", () => {
    expect(flowerKind("activity-1", 3)).toBe(flowerKind("activity-1", 3));
  });

  it("gives different activities every kind of flower", () => {
    const kinds = Array.from({ length: 30 }, (_, i) =>
      flowerKind(`activity-${i}`, 3),
    );
    expect(new Set(kinds)).toEqual(new Set([0, 1, 2]));
  });
});
