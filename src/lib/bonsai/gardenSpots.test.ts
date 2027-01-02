import { describe, expect, it } from "vitest";
import { findOpenSpot, GARDEN_MIDDLE } from "./gardenSpots";
import type { BonsaiTree, GardenPosition } from "./schema";

const treeAt = (gardenPosition?: GardenPosition): BonsaiTree => ({
  id: "t1",
  speciesId: "pine",
  activeDaysCount: 0,
  acquiredAt: "2026-01-01",
  prunedBranches: [],
  gardenPosition,
});

describe("findOpenSpot", () => {
  it("starts in the middle of an empty garden", () => {
    expect(findOpenSpot([])).toEqual(GARDEN_MIDDLE);
  });

  it("steps in front of a tree in the middle", () => {
    expect(findOpenSpot([treeAt(GARDEN_MIDDLE)])).toEqual({ x: 50, y: 78 });
  });

  it("counts a tree with no saved position as being in the middle", () => {
    expect(findOpenSpot([treeAt()])).toEqual({ x: 50, y: 78 });
  });

  it("avoids a spot a tree only partly covers", () => {
    // Overlaps both middle spots and both to the right, but not the left
    const trees = [treeAt({ x: 55, y: 60 })];
    expect(findOpenSpot(trees)).toEqual({ x: 38, y: 50 });
  });

  it("gives each new tree its own spot until the garden is full", () => {
    const trees: BonsaiTree[] = [];
    for (let i = 0; i < 14; i++) trees.push(treeAt(findOpenSpot(trees)));
    const taken = trees.map((t) => JSON.stringify(t.gardenPosition));
    expect(new Set(taken).size).toBe(14);
    expect(findOpenSpot(trees)).toEqual(GARDEN_MIDDLE);
  });
});
