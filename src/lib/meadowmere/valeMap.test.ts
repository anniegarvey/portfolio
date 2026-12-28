import { describe, expect, it } from "vitest";
import {
  ALL_ANIMAL_IDS,
  ALL_KEEPSAKE_IDS,
  ALL_QUEST_IDS,
  MAX_PLOTS,
} from "./catalog";
import { makeMeadowmereState } from "./testFixtures";
import {
  FARMER_START,
  fallowPlotTiles,
  featureAt,
  isInBounds,
  isWalkable,
  TILE_SIZE,
  type Tile,
  terrainAt,
  terrainRemark,
  VALE_HEIGHT,
  VALE_WIDTH,
  valeFeatures,
} from "./valeMap";

const stateWithPlots = (count: number, lastAdvanceDate = "2026-06-20") =>
  makeMeadowmereState({
    plots: Array.from({ length: count }, (_, i) => ({
      id: `plot-${i}`,
      planting: null,
    })),
    // Every quest done, so every keepsake is standing too: the invariants below
    // have to hold for the most crowded the Vale will ever be.
    completedQuestIds: [...ALL_QUEST_IDS],
    // Set, so the cat is standing in the Vale for every invariant below — an
    // unset date is a game that hasn't opened yet, which the provider fixes on
    // mount before anything is drawn.
    lastAdvanceDate,
  });

/**
 * Every tile the cat is ever placed on, found by turning the date over a year
 * and a bit. The perch list is private, so the rotation is exercised through the
 * only door it has: what the day it was last advanced on puts on the map.
 */
function everyCatTile(): Tile[] {
  const found = new Map<string, Tile>();
  for (let day = 0; day < 400; day += 1) {
    const date = new Date(Date.UTC(2026, 0, 1 + day))
      .toISOString()
      .slice(0, 10);
    const cat = valeFeatures(stateWithPlots(MAX_PLOTS, date)).find(
      (feature) => feature.kind === "cat",
    );
    if (cat !== undefined) found.set(`${cat.x},${cat.y}`, cat);
  }
  return [...found.values()];
}

/** Every tile the farmer can walk to from `start`, as "x,y" keys. */
function reachableFrom(
  state: ReturnType<typeof stateWithPlots>,
  start: Tile,
): Set<string> {
  const seen = new Set([`${start.x},${start.y}`]);
  const queue: Tile[] = [start];
  while (queue.length > 0) {
    const { x, y } = queue.shift() as Tile;
    const next = [
      { x, y: y - 1 },
      { x, y: y + 1 },
      { x: x - 1, y },
      { x: x + 1, y },
    ].filter(
      (tile) =>
        !seen.has(`${tile.x},${tile.y}`) && isWalkable(state, tile.x, tile.y),
    );
    for (const tile of next) {
      seen.add(`${tile.x},${tile.y}`);
      queue.push(tile);
    }
  }
  return seen;
}

describe("valeMap", () => {
  describe("grid", () => {
    it("is 22 tiles wide and 12 tall", () => {
      expect(VALE_WIDTH).toBe(22);
      expect(VALE_HEIGHT).toBe(12);
    });

    it("exposes a positive tile size for the SVG viewBox", () => {
      expect(TILE_SIZE).toBeGreaterThan(0);
    });

    it("treats tiles outside the grid as out of bounds", () => {
      expect(isInBounds(0, 0)).toBe(true);
      expect(isInBounds(VALE_WIDTH - 1, VALE_HEIGHT - 1)).toBe(true);
      expect(isInBounds(-1, 0)).toBe(false);
      expect(isInBounds(0, -1)).toBe(false);
      expect(isInBounds(VALE_WIDTH, 0)).toBe(false);
      expect(isInBounds(0, VALE_HEIGHT)).toBe(false);
    });
  });

  describe("terrainAt", () => {
    it("fences the map in with hedge on every edge row", () => {
      for (let x = 0; x < VALE_WIDTH; x++) {
        expect(terrainAt(x, 0)).toBe("hedge");
        expect(terrainAt(x, VALE_HEIGHT - 1)).toBe("hedge");
      }
    });

    it("runs the river down the west side", () => {
      expect(terrainAt(0, 6)).toBe("water");
      expect(terrainAt(1, 6)).toBe("water");
    });

    it("runs the lane down x=14", () => {
      expect(terrainAt(14, 5)).toBe("path");
    });

    it("puts the farmhouse at the top left", () => {
      expect(terrainAt(4, 1)).toBe("farmhouse");
    });

    it("reads out of bounds as hedge so callers need no bounds check", () => {
      expect(terrainAt(-1, 5)).toBe("hedge");
      expect(terrainAt(VALE_WIDTH, 5)).toBe("hedge");
    });
  });

  describe("valeFeatures", () => {
    it("places one plot feature per plot the player owns", () => {
      const features = valeFeatures(stateWithPlots(6));
      expect(features.filter((f) => f.kind === "plot")).toHaveLength(6);
    });

    it("adds plot features as quests hand over land", () => {
      const features = valeFeatures(stateWithPlots(MAX_PLOTS));
      expect(features.filter((f) => f.kind === "plot")).toHaveLength(MAX_PLOTS);
    });

    it("gives every plot its own tile", () => {
      const plots = valeFeatures(stateWithPlots(MAX_PLOTS)).filter(
        (f) => f.kind === "plot",
      );
      const tiles = new Set(plots.map((p) => `${p.x},${p.y}`));
      expect(tiles.size).toBe(MAX_PLOTS);
    });

    it("shows every site even while they are locked", () => {
      const features = valeFeatures(stateWithPlots(6));
      expect(features.filter((f) => f.kind === "site")).toHaveLength(6);
    });

    it("stands a home for everyone in the valley, and Isla's once she is here", () => {
      const homes = (state: ReturnType<typeof stateWithPlots>) =>
        valeFeatures(state)
          .filter((f) => f.kind === "cottage")
          .map((c) => c.neighbourId)
          .sort();
      expect(homes(makeMeadowmereState())).toEqual([
        "bram",
        "marigold",
        "nessa",
        "wren",
      ]);
      expect(homes(stateWithPlots(6))).toContain("isla");
    });

    it("stands no keepsakes on a farm that has finished no quests", () => {
      const fresh = makeMeadowmereState({ lastAdvanceDate: "2026-06-20" });
      expect(valeFeatures(fresh).filter((f) => f.kind === "keepsake")).toEqual(
        [],
      );
    });

    it("stands a keepsake once the quest that gives it is done", () => {
      const state = makeMeadowmereState({
        completedQuestIds: ["a-scarecrow-for-the-field"],
      });
      const keepsakes = valeFeatures(state).filter(
        (f) => f.kind === "keepsake",
      );
      expect(keepsakes).toEqual([
        expect.objectContaining({ keepsakeId: "scarecrow" }),
      ]);
    });

    it("stands every keepsake once every quest is done", () => {
      const keepsakes = valeFeatures(stateWithPlots(MAX_PLOTS)).filter(
        (f) => f.kind === "keepsake",
      );
      expect(keepsakes).toHaveLength(ALL_KEEPSAKE_IDS.length);
    });

    it("keeps the yard empty until a quest brings somebody to it", () => {
      const fresh = makeMeadowmereState();
      expect(valeFeatures(fresh).filter((f) => f.kind === "animal")).toEqual(
        [],
      );
    });

    it("stands every animal in the yard once every quest is done", () => {
      const animals = valeFeatures(stateWithPlots(MAX_PLOTS)).filter(
        (f) => f.kind === "animal",
      );
      expect(animals.map((f) => f.animalId).sort()).toEqual(
        [...ALL_ANIMAL_IDS].sort(),
      );
    });

    it("stands exactly one seed stall", () => {
      expect(
        valeFeatures(stateWithPlots(6)).filter((f) => f.kind === "stall"),
      ).toHaveLength(1);
    });

    it("never puts two features on the same tile", () => {
      const features = valeFeatures(stateWithPlots(MAX_PLOTS));
      const tiles = new Set(features.map((f) => `${f.x},${f.y}`));
      expect(tiles.size).toBe(features.length);
    });
  });

  describe("fallowPlotTiles", () => {
    it("lists the beds not yet handed over", () => {
      expect(fallowPlotTiles(stateWithPlots(6))).toHaveLength(MAX_PLOTS - 6);
    });

    it("is empty once the farm is full", () => {
      expect(fallowPlotTiles(stateWithPlots(MAX_PLOTS))).toEqual([]);
    });

    it("never overlaps a placed plot", () => {
      const state = stateWithPlots(9);
      const placed = new Set(
        valeFeatures(state)
          .filter((f) => f.kind === "plot")
          .map((f) => `${f.x},${f.y}`),
      );
      for (const tile of fallowPlotTiles(state)) {
        expect(placed.has(`${tile.x},${tile.y}`)).toBe(false);
      }
    });
  });

  describe("featureAt", () => {
    it("finds the feature standing on a tile", () => {
      const state = stateWithPlots(6);
      expect(featureAt(state, 5, 3)).toMatchObject({ kind: "plot", index: 0 });
    });

    it("returns null for open ground", () => {
      expect(featureAt(stateWithPlots(6), 14, 6)).toBeNull();
    });

    it("returns null on a bed the player doesn't own yet", () => {
      expect(featureAt(stateWithPlots(6), 5, 9)).toBeNull();
    });
  });

  describe("isWalkable", () => {
    it("lets the farmer onto grass and path", () => {
      expect(isWalkable(stateWithPlots(6), 14, 6)).toBe(true);
      expect(isWalkable(stateWithPlots(6), 2, 1)).toBe(true);
    });

    it("stops the farmer at the hedge, the river and the farmhouse", () => {
      const state = stateWithPlots(6);
      expect(isWalkable(state, 0, 0)).toBe(false);
      expect(isWalkable(state, 1, 5)).toBe(false);
      expect(isWalkable(state, 4, 1)).toBe(false);
    });

    it("stops the farmer walking onto a feature", () => {
      const state = stateWithPlots(6);
      expect(isWalkable(state, 5, 3)).toBe(false);
      expect(isWalkable(state, 18, 2)).toBe(false);
      expect(isWalkable(state, 8, 2)).toBe(false);
    });

    it("opens a bed's tile back up only until the plot is placed", () => {
      expect(isWalkable(stateWithPlots(6), 5, 9)).toBe(true);
      expect(isWalkable(stateWithPlots(MAX_PLOTS), 5, 9)).toBe(false);
    });

    it("refuses tiles outside the grid", () => {
      expect(isWalkable(stateWithPlots(6), -1, 6)).toBe(false);
    });
  });

  describe("FARMER_START", () => {
    it("stands the farmer on walkable ground", () => {
      expect(
        isWalkable(stateWithPlots(MAX_PLOTS), FARMER_START.x, FARMER_START.y),
      ).toBe(true);
    });
  });

  describe("sight lines", () => {
    // Cottages are drawn half a tile taller than they stand, and the scene
    // paints back to front — so anything on the tile above one is hidden by
    // its roof.
    it("puts nothing on the tile directly above a cottage", () => {
      const state = stateWithPlots(MAX_PLOTS);
      const features = valeFeatures(state);
      for (const cottage of features.filter((f) => f.kind === "cottage")) {
        expect(
          features.find((f) => f.x === cottage.x && f.y === cottage.y - 1),
        ).toBeUndefined();
      }
    });
  });

  describe("the cat", () => {
    it("is not out yet on a game that has never had a day turn", () => {
      const fresh = makeMeadowmereState({ lastAdvanceDate: undefined });
      expect(valeFeatures(fresh).find((f) => f.kind === "cat")).toBeUndefined();
    });

    it("settles somewhere new as the days turn", () => {
      // The whole surprise is that it moves; one fixed spot would be scenery.
      // Over a year the rotation reaches every perch it has, spread evenly — a
      // lower bound rather than an exact count, so a perch can be added or
      // dropped without rewriting the test.
      expect(everyCatTile().length).toBeGreaterThanOrEqual(5);
    });

    it("puts the cat in the same place every time for a given day", () => {
      // The scene re-derives every feature on every render, so a cat that moved
      // between renders would flicker across the valley.
      const catTile = () =>
        valeFeatures(stateWithPlots(MAX_PLOTS)).find((f) => f.kind === "cat");
      expect(catTile()).toEqual(catTile());
    });

    /**
     * The one that matters. A cat is a feature, and features block movement — so
     * a cat on walkable ground would be a wall that moves every morning, able to
     * shut off the only way round to a plot or a cottage door.
     */
    it("only ever sits where the farmer could never have stood anyway", () => {
      const withoutCat = stateWithPlots(MAX_PLOTS, undefined);
      for (const cat of everyCatTile()) {
        expect(
          isWalkable(withoutCat, cat.x, cat.y),
          `the cat at ${cat.x},${cat.y} is standing on open ground`,
        ).toBe(false);
      }
    });

    it("always leaves somewhere to stand and reach it from", () => {
      for (const cat of everyCatTile()) {
        const state = stateWithPlots(MAX_PLOTS);
        const beside = [
          [cat.x, cat.y - 1],
          [cat.x, cat.y + 1],
          [cat.x - 1, cat.y],
          [cat.x + 1, cat.y],
        ].some(([x, y]) => isWalkable(state, x, y));
        expect(beside, `the cat at ${cat.x},${cat.y} can't be reached`).toBe(
          true,
        );
      }
    });

    it("never perches on top of something else", () => {
      for (const cat of everyCatTile()) {
        const others = valeFeatures(stateWithPlots(MAX_PLOTS)).filter(
          (f) => f.kind !== "cat" && f.x === cat.x && f.y === cat.y,
        );
        expect(others, `something else stands at ${cat.x},${cat.y}`).toEqual(
          [],
        );
      }
    });
  });

  describe("the otter", () => {
    /** Every tile it is ever on, found the way the cat's are. */
    const tiles = new Map<string, Tile>();
    for (let day = 0; day < 100; day += 1) {
      const date = new Date(Date.UTC(2026, 0, 1 + day))
        .toISOString()
        .slice(0, 10);
      const otter = valeFeatures(stateWithPlots(MAX_PLOTS, date)).find(
        (f) => f.kind === "otter",
      );
      if (otter !== undefined) tiles.set(`${otter.x},${otter.y}`, otter);
    }

    it("only turns up once it has its lilies", () => {
      const before = makeMeadowmereState({ lastAdvanceDate: "2026-06-20" });
      expect(valeFeatures(before).some((f) => f.kind === "otter")).toBe(false);
      expect(tiles.size).toBeGreaterThan(2);
    });

    it("floats on open water, within reach of the bank and on nothing else", () => {
      for (const { x, y } of tiles.values()) {
        const state = stateWithPlots(MAX_PLOTS);
        expect(terrainAt(x, y)).toBe("water");
        expect(isWalkable(state, x + 1, y), `the bank beside ${x},${y}`).toBe(
          true,
        );
        const others = valeFeatures(state).filter(
          (f) => f.kind !== "otter" && f.x === x && f.y === y,
        );
        expect(others, `something else is at ${x},${y}`).toEqual([]);
      }
    });
  });

  describe("terrainRemark", () => {
    it("answers for the scenery that stops the farmer", () => {
      expect(terrainRemark(0, 6)).toContain("river");
      expect(terrainRemark(0, 0)).toContain("hedge");
      expect(terrainRemark(19, 1)).toContain("stones");
      expect(terrainRemark(4, 1)).toContain("Home");
    });

    it("has nothing to say about ground the farmer can simply walk onto", () => {
      expect(terrainRemark(14, 6)).toBeNull();
      expect(terrainRemark(2, 1)).toBeNull();
    });
  });

  describe("reachability", () => {
    // Keepsakes stand on open ground, so each one is a new wall. Checked as
    // one connected valley, not just a free tile beside each feature: a free
    // tile the farmer can't get to is no better than none.
    it("keeps every open tile reachable from the farmhouse door", () => {
      const state = stateWithPlots(MAX_PLOTS);
      const seen = reachableFrom(state, FARMER_START);
      for (let y = 0; y < VALE_HEIGHT; y++) {
        for (let x = 0; x < VALE_WIDTH; x++) {
          if (isWalkable(state, x, y)) {
            expect(seen.has(`${x},${y}`), `${x},${y} is cut off`).toBe(true);
          }
        }
      }
    });

    // The yard is meant to be strolled through, not squeezed past.
    it("leaves open ground all the way round every animal", () => {
      const state = stateWithPlots(MAX_PLOTS);
      const animals = valeFeatures(state).filter((f) => f.kind === "animal");
      const ring = [-1, 0, 1]
        .flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy]))
        .filter(([dx, dy]) => dx !== 0 || dy !== 0);
      expect(animals.length).toBeGreaterThan(0);
      for (const { x, y } of animals) {
        const blocked = ring.filter(
          ([dx, dy]) => !isWalkable(state, x + dx, y + dy),
        );
        expect(blocked, `beside the animal at ${x},${y}`).toEqual([]);
      }
    });

    // Every feature must have somewhere to stand beside it, or the loop it
    // belongs to becomes unplayable.
    it("leaves a walkable tile beside every feature on a full farm", () => {
      const state = stateWithPlots(MAX_PLOTS);
      for (const feature of valeFeatures(state)) {
        const adjacent = [
          [feature.x, feature.y - 1],
          [feature.x, feature.y + 1],
          [feature.x - 1, feature.y],
          [feature.x + 1, feature.y],
        ].some(([x, y]) => isWalkable(state, x, y));
        expect(
          adjacent,
          `${feature.kind} at ${feature.x},${feature.y} is walled in`,
        ).toBe(true);
      }
    });
  });
});
