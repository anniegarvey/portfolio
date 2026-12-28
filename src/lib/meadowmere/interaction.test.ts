import { describe, expect, it } from "vitest";
import { FORAGES_PER_DAY } from "./catalog";
import { interactionFor } from "./interaction";
import { makeMeadowmereState, makePlanting, makePlot } from "./testFixtures";
import type { Feature } from "./valeMap";

const TODAY = "2026-06-20";

const PLOT_0: Feature = { kind: "plot", x: 3, y: 3, index: 0 };
const HEDGEROW: Feature = { kind: "site", x: 5, y: 0, siteId: "hedgerow" };
const RIVERBANK: Feature = { kind: "site", x: 0, y: 6, siteId: "riverbank" };
const STONEWOOD: Feature = { kind: "site", x: 14, y: 1, siteId: "stonewood" };
const COTTAGE: Feature = { kind: "cottage", x: 12, y: 2, neighbourId: "nessa" };
const STALL: Feature = { kind: "stall", x: 6, y: 2 };

describe("interactionFor", () => {
  describe("bare plots", () => {
    it("says which seed is missing when none is chosen", () => {
      const state = makeMeadowmereState({ plots: [makePlot()] });
      const result = interactionFor(state, PLOT_0, null, TODAY);
      expect(result.action).toBeNull();
      expect(result.label).toBe("Plot 1 — bare soil, needs a seed in hand");
    });

    it("says where seeds are, going by whether the player has any", () => {
      const withSeeds = makeMeadowmereState({ seeds: { parsnip: 2 } });
      expect(interactionFor(withSeeds, PLOT_0, null, TODAY).detail).toBe(
        "Pick one from above the map.",
      );
      const without = makeMeadowmereState({ seeds: { parsnip: 0 } });
      expect(interactionFor(without, PLOT_0, null, TODAY).detail).toBe(
        "Buy some at the seed stall.",
      );
    });

    it("offers to sow when a seed is chosen and in the pouch", () => {
      const state = makeMeadowmereState({
        plots: [makePlot()],
        seeds: { parsnip: 2 },
      });
      const result = interactionFor(state, PLOT_0, "parsnip", TODAY);
      expect(result.action).toEqual({
        type: "plant",
        plotId: makePlot().id,
        cropId: "parsnip",
      });
      expect(result.label).toBe("Sow Parsnip in Plot 1");
    });

    it("refuses to sow a seed the player has run out of", () => {
      const state = makeMeadowmereState({
        plots: [makePlot()],
        seeds: { parsnip: 0 },
      });
      const result = interactionFor(state, PLOT_0, "parsnip", TODAY);
      expect(result.action).toBeNull();
      expect(result.label).toBe("Plot 1 — no Parsnip seed left");
    });

    it("refuses to sow a crop that isn't unlocked", () => {
      const state = makeMeadowmereState({
        plots: [makePlot()],
        seeds: { pumpkin: 3 },
        unlockedCropIds: ["parsnip"],
      });
      expect(interactionFor(state, PLOT_0, "pumpkin", TODAY).action).toBeNull();
    });
  });

  describe("the river", () => {
    const jetty = { kind: "site", x: 1, y: 4, siteId: "jetty" } as const;

    it("doesn't name somebody the player hasn't met", () => {
      expect(
        interactionFor(makeMeadowmereState(), jetty, null, TODAY).detail,
      ).toBe("Somebody you haven’t met yet will show you the way.");
      const met = makeMeadowmereState({
        completedQuestIds: ["a-light-on-the-river"],
      });
      expect(interactionFor(met, jetty, null, TODAY).detail).toBe(
        "Isla will show you the way.",
      );
    });

    it("lets the farmer greet the otter", () => {
      const otter = { kind: "otter", x: 1, y: 7 } as const;
      const result = interactionFor(makeMeadowmereState(), otter, null, TODAY);
      expect(result.action).toEqual({ type: "pet", who: "otter" });
      expect(result.label).toBe("Say hello to the otter");
    });
  });

  describe("animals", () => {
    const sheep = { kind: "animal", x: 11, y: 9, animalId: "sheep" } as const;
    const state = (last?: string) =>
      makeMeadowmereState({
        completedQuestIds: ["who-ate-the-washing"],
        animalsCollected: last === undefined ? undefined : { sheep: last },
      });

    it("offers what the animal has ready", () => {
      const result = interactionFor(state(), sheep, null, TODAY);
      expect(result.action).toEqual({ type: "collect", animalId: "sheep" });
      expect(result.label).toBe("Collect Wool from the sheep");
    });

    it("offers a pet instead, and says when there will be more", () => {
      const result = interactionFor(state(TODAY), sheep, null, TODAY);
      expect(result.action).toEqual({ type: "pet", who: "sheep" });
      expect(result.label).toBe("Pet the sheep");
      expect(result.detail).toBe("More to collect in 3 days.");
      expect(
        interactionFor(state("2026-06-18"), sheep, null, TODAY).detail,
      ).toBe("More to collect tomorrow.");
    });
  });

  describe("growing plots", () => {
    it("offers water while the crop is unwatered today", () => {
      const state = makeMeadowmereState({
        plots: [makePlot({ planting: makePlanting({ plantedDate: TODAY }) })],
      });
      const result = interactionFor(state, PLOT_0, null, TODAY);
      expect(result.action).toEqual({ type: "water", plotId: makePlot().id });
      expect(result.label).toBe("Water Parsnip in Plot 1");
    });

    it("has nothing to do once watered today", () => {
      const state = makeMeadowmereState({
        plots: [
          makePlot({
            planting: makePlanting({
              plantedDate: TODAY,
              lastWateredDate: TODAY,
            }),
          }),
        ],
      });
      const result = interactionFor(state, PLOT_0, null, TODAY);
      expect(result.action).toBeNull();
      expect(result.label).toBe("Plot 1 — Parsnip, watered today");
    });

    it("says how long a crop has left, which its picture cannot", () => {
      // Parsnip matures in two days.
      const sownOn = (plantedDate: string, lastWateredDate?: string) =>
        interactionFor(
          makeMeadowmereState({
            plots: [
              makePlot({
                planting: makePlanting({ plantedDate, lastWateredDate }),
              }),
            ],
          }),
          PLOT_0,
          null,
          TODAY,
        ).detail;
      expect(sownOn(TODAY)).toBe(
        "Ripe in 2 days. Watering adds one to the harvest.",
      );
      expect(sownOn("2026-06-19")).toBe(
        "Ripe tomorrow. Watering adds one to the harvest.",
      );
      expect(sownOn(TODAY, TODAY)).toBe("Ripe in 2 days.");
      expect(sownOn("2026-06-18")).toBeUndefined();
    });

    it("offers harvest over water once ripe", () => {
      // Parsnip matures in two days.
      const state = makeMeadowmereState({
        plots: [
          makePlot({ planting: makePlanting({ plantedDate: "2026-06-18" }) }),
        ],
      });
      const result = interactionFor(state, PLOT_0, null, TODAY);
      expect(result.action).toEqual({ type: "harvest", plotId: makePlot().id });
      expect(result.label).toBe("Harvest Parsnip from Plot 1");
    });

    it("still offers harvest when a seed is selected", () => {
      const state = makeMeadowmereState({
        plots: [
          makePlot({ planting: makePlanting({ plantedDate: "2026-06-18" }) }),
        ],
        seeds: { parsnip: 5 },
      });
      expect(interactionFor(state, PLOT_0, "parsnip", TODAY).action).toEqual({
        type: "harvest",
        plotId: makePlot().id,
      });
    });
  });

  describe("sites", () => {
    it("offers a forage trip at an unlocked site", () => {
      const state = makeMeadowmereState({ foragesToday: 0 });
      const result = interactionFor(state, HEDGEROW, null, TODAY);
      expect(result.action).toEqual({ type: "forage", siteId: "hedgerow" });
      expect(result.label).toBe(
        `Forage The Hedgerow (${FORAGES_PER_DAY} trips left)`,
      );
    });

    it("counts down the trips left in the prompt, singular on the last one", () => {
      const state = makeMeadowmereState({ foragesToday: FORAGES_PER_DAY - 1 });
      expect(interactionFor(state, HEDGEROW, null, TODAY).label).toBe(
        "Forage The Hedgerow (1 trip left)",
      );
    });

    it("says what a trip here can turn up, which the map cannot show", () => {
      const state = makeMeadowmereState({ foragesToday: 0 });
      // The catalog has always known the pool; until now nothing said it out
      // loud, so a trip produced an item the player had never heard of.
      expect(interactionFor(state, HEDGEROW, null, TODAY).detail).toBe(
        "Acorn, Bramble Berry or Feather — gifts, and what quests ask for.",
      );
    });

    it("keeps the pool out of the button's name, which stays short", () => {
      const state = makeMeadowmereState({ foragesToday: 0 });
      // The label is recited on every pass over nineteen tiles; the detail is
      // worth hearing once, when the farmer walks up.
      expect(interactionFor(state, HEDGEROW, null, TODAY).label).not.toContain(
        "Acorn",
      );
    });

    it("explains when the day's trips are spent", () => {
      const state = makeMeadowmereState({ foragesToday: FORAGES_PER_DAY });
      const result = interactionFor(state, HEDGEROW, null, TODAY);
      expect(result.action).toBeNull();
      expect(result.label).toBe("The Hedgerow — no forage trips left today");
      expect(result.detail).toBe("Your trips come back tomorrow morning.");
    });

    it("shows a locked site as a place you can see but not use", () => {
      const state = makeMeadowmereState({ unlockedSiteIds: ["hedgerow"] });
      const result = interactionFor(state, RIVERBANK, null, TODAY);
      expect(result.action).toBeNull();
      expect(result.label).toBe("The Riverbank — you don’t know the way yet");
    });

    it("names who opens a locked site, so it isn't a dead end", () => {
      const state = makeMeadowmereState({ unlockedSiteIds: ["hedgerow"] });
      // Both locked sites are opened by a quest, and nothing on the map says
      // that the route through is a neighbour rather than a purchase.
      expect(interactionFor(state, RIVERBANK, null, TODAY).detail).toBe(
        "Bram will show you the way.",
      );
      expect(interactionFor(state, STONEWOOD, null, TODAY).detail).toBe(
        "Marigold will show you the way.",
      );
    });

    it("opens the site up once a quest unlocks it", () => {
      const state = makeMeadowmereState({
        unlockedSiteIds: ["hedgerow", "riverbank"],
      });
      expect(interactionFor(state, RIVERBANK, null, TODAY).action).toEqual({
        type: "forage",
        siteId: "riverbank",
      });
    });
  });

  describe("cottages and the stall", () => {
    it("always lets the farmer call on a neighbour", () => {
      const result = interactionFor(
        makeMeadowmereState(),
        COTTAGE,
        null,
        TODAY,
      );
      expect(result.action).toEqual({ type: "visit", neighbourId: "nessa" });
      expect(result.label).toBe("Call on Nessa");
    });

    it("always opens the seed stall", () => {
      const result = interactionFor(makeMeadowmereState(), STALL, null, TODAY);
      expect(result.action).toEqual({ type: "shop" });
      expect(result.label).toBe("Browse the seed stall");
    });
  });

  it("gives every interaction a label that stands alone as a button name", () => {
    const state = makeMeadowmereState({ plots: [makePlot()] });
    for (const feature of [PLOT_0, HEDGEROW, RIVERBANK, COTTAGE, STALL]) {
      expect(interactionFor(state, feature, null, TODAY).label).not.toBe("");
    }
  });
});

describe("keepsakes", () => {
  const SCARECROW: Feature = {
    kind: "keepsake",
    x: 2,
    y: 6,
    keepsakeId: "scarecrow",
  };

  it("names the keepsake and says something about it, with nothing to do", () => {
    const result = interactionFor(
      makeMeadowmereState(),
      SCARECROW,
      null,
      TODAY,
    );
    expect(result.action).toBeNull();
    expect(result.label).toBe("Scarecrow");
    expect(result.detail).toContain("Bram");
  });
});
