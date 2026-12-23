import { describe, expect, it } from "vitest";
import { ALL_SPECIES_IDS, RECIPES, SPECIES } from "./catalog";
import type { PetSpot, Posture, SpeciesId } from "./schema";

const POSTURE_WORDS: Record<Posture, RegExp> = {
  "crouch-low": /crouch low/i,
  "sit-still": /sit .*still/i,
  "slow-blink": /blink slowly/i,
};
const PET_SPOT_WORDS: Record<PetSpot, RegExp> = {
  chin: /chin/i,
  back: /back/i,
  "behind-ears": /behind .*ears/i,
};

describe("species catalog", () => {
  it("gives every species clear hints that match what it really likes", () => {
    for (const id of ALL_SPECIES_IDS) {
      const species = SPECIES[id];
      expect(species.id).toBe(id);
      expect(species.clearTreatHint.toLowerCase(), id).toContain(
        RECIPES[species.favouriteTreat].name.toLowerCase(),
      );
      expect(species.clearPostureHint, id).toMatch(
        POSTURE_WORDS[species.preferredPosture],
      );
      expect(species.clearPetSpotHint, id).toMatch(
        PET_SPOT_WORDS[species.preferredPetSpot],
      );
    }
  });

  it("has a common, an uncommon and a rare from the pond, the night and the woodland floor", () => {
    const sets: SpeciesId[][] = [
      ["duckling", "kingfisher", "lilyback"],
      ["pipistrelle", "dormouse", "starcub"],
      ["snail", "toad", "capling"],
    ];
    for (const set of sets) {
      expect(set.map((id) => SPECIES[id]?.rarity)).toEqual([
        "common",
        "uncommon",
        "rare",
      ]);
    }
  });
});
