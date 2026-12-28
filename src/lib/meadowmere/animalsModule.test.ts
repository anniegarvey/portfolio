import { describe, expect, it } from "vitest";
import { canCollect, collectFromAnimal, daysUntilReady } from "./animalsModule";
import { ALL_ANIMAL_IDS, ANIMALS } from "./catalog";
import { itemCount } from "./inventory";
import type { MeadowmereState } from "./schema";
import { MeadowmereStateSchema } from "./schema";
import { makeMeadowmereState } from "./testFixtures";

const TODAY = "2026-06-20";

/** A yard with the hens and the sheep in it, but no goat. */
const yard = (animalsCollected?: MeadowmereState["animalsCollected"]) =>
  makeMeadowmereState({
    completedQuestIds: ["room-for-two", "who-ate-the-washing"],
    animalsCollected,
  });

describe("daysUntilReady", () => {
  it("is ready from the moment the animal moves in", () => {
    expect(daysUntilReady(yard(), "hens", TODAY)).toBe(0);
  });

  it("counts down from the last collecting", () => {
    expect(daysUntilReady(yard({ sheep: TODAY }), "sheep", TODAY)).toBe(3);
    expect(daysUntilReady(yard({ sheep: "2026-06-18" }), "sheep", TODAY)).toBe(
      1,
    );
    expect(daysUntilReady(yard({ sheep: "2026-06-17" }), "sheep", TODAY)).toBe(
      0,
    );
  });

  it("stays ready however long the farm is left", () => {
    expect(daysUntilReady(yard({ hens: "2025-01-01" }), "hens", TODAY)).toBe(0);
  });
});

describe("collectFromAnimal", () => {
  it("puts the gift in the larder and marks the day", () => {
    const result = collectFromAnimal(
      yard({ sheep: "2026-06-01" }),
      "hens",
      TODAY,
    );

    expect(result).toMatchObject({
      animalId: "hens",
      itemId: "egg",
      amount: 2,
    });
    expect(itemCount(result?.state as MeadowmereState, "egg")).toBe(2);
    expect(result?.state.animalsCollected).toEqual({
      hens: TODAY,
      sheep: "2026-06-01",
    });
  });

  it("gives the same after a month away as after a day", () => {
    const amount = (last: string) =>
      collectFromAnimal(yard({ hens: last }), "hens", TODAY)?.amount;
    expect(amount("2026-05-20")).toBe(amount("2026-06-19"));
  });

  it("gives nothing twice in one day", () => {
    const once = collectFromAnimal(yard(), "hens", TODAY);
    expect(
      collectFromAnimal(once?.state as MeadowmereState, "hens", TODAY),
    ).toBeNull();
  });

  it("gives nothing from an animal who doesn't live here yet", () => {
    expect(canCollect(yard(), "goat", TODAY)).toBe(false);
    expect(collectFromAnimal(yard(), "goat", TODAY)).toBeNull();
  });
});

describe("saves", () => {
  it("still reads one from before there were animals", () => {
    const { animalsCollected: _, ...older } = makeMeadowmereState();
    expect(MeadowmereStateSchema.safeParse(older).success).toBe(true);
  });

  it("keeps the days each animal was collected from", () => {
    const parsed = MeadowmereStateSchema.parse(yard({ hens: TODAY }));
    expect(parsed.animalsCollected).toEqual({ hens: TODAY });
  });
});

describe("the catalog", () => {
  it("has every animal say something different on a second pet", () => {
    for (const id of ALL_ANIMAL_IDS) {
      const { remarks } = ANIMALS[id];
      expect(new Set(remarks).size, id).toBe(remarks.length);
      expect(remarks.length, id).toBeGreaterThan(1);
    }
  });
});
