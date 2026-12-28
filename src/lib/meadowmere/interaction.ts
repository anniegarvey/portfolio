import { daysUntilReady } from "./animalsModule";
import { ANIMALS, CROPS, ITEMS, KEEPSAKES, NEIGHBOURS, SITES } from "./catalog";
import { canPlant, canWater, daysUntilRipe, isRipe } from "./farmingModule";
import { canForage, foragesLeft } from "./foragingModule";
import { seedCount } from "./inventory";
import { neighboursHere, siteUnlockGiver } from "./questsModule";
import type {
  AnimalId,
  CropId,
  MeadowmereState,
  NeighbourId,
  SiteId,
} from "./schema";
import type { Feature } from "./valeMap";

/** Everyone who can be petted, or at least said hello to. */
export type PetId = AnimalId | "cat" | "otter";

/**
 * What activating a feature does. The world resolves these against the game
 * modules; nothing here touches state itself.
 */
export type InteractionAction =
  | { type: "plant"; plotId: string; cropId: CropId }
  | { type: "water"; plotId: string }
  | { type: "harvest"; plotId: string }
  | { type: "forage"; siteId: SiteId }
  | { type: "visit"; neighbourId: NeighbourId }
  | { type: "shop" }
  | { type: "collect"; animalId: AnimalId }
  | { type: "pet"; who: PetId };

export interface Interaction {
  /**
   * What pressing the action key does here, or null when the farmer can stand
   * and look at the feature but has nothing to do with it right now.
   */
  action: InteractionAction | null;
  /**
   * Imperative when there's something to do ("Water Plot 4"), explanatory when
   * there isn't ("Plot 4 — watered today"). Doubles as the accessible name of
   * the feature's button, so it must stand alone.
   */
  label: string;
  /**
   * What the label hasn't room to teach: what a place yields, how a shut one
   * opens, or when a crop will be ripe. Shown under the prompt when the farmer walks up to something and left
   * out of the button's name, which is recited on every pass over the map and
   * has to stay short.
   */
  detail?: string;
}

function plotInteraction(
  state: MeadowmereState,
  index: number,
  selectedCropId: CropId | null,
  today: string,
): Interaction {
  const plot = state.plots[index];
  const name = `Plot ${index + 1}`;

  if (plot.planting === null) {
    if (selectedCropId === null) {
      // Names the way out as well as the state, because this label is also the
      // hotspot's accessible name: "needs a seed in hand" still reads as a name
      // for the tile, while pointing at the pouch it has to come from. Sowing
      // is the one step of Meadowmere a new player cannot guess.
      return {
        action: null,
        label: `${name} — bare soil, needs a seed in hand`,
        detail: state.unlockedCropIds.some((id) => seedCount(state, id) > 0)
          ? "Pick one from above the map."
          : "Buy some at the seed stall.",
      };
    }
    const crop = CROPS[selectedCropId];
    if (!canPlant(state, plot.id, selectedCropId)) {
      return { action: null, label: `${name} — no ${crop.name} seed left` };
    }
    return {
      action: { type: "plant", plotId: plot.id, cropId: selectedCropId },
      label: `Sow ${crop.name} in ${name}`,
    };
  }

  const crop = CROPS[plot.planting.cropId];
  if (isRipe(plot.planting, today)) {
    return {
      action: { type: "harvest", plotId: plot.id },
      label: `Harvest ${crop.name} from ${name}`,
    };
  }
  // Crops grow in real days, which nothing on the map says.
  const daysLeft = daysUntilRipe(plot.planting, today);
  const ripens =
    daysLeft === 1 ? "Ripe tomorrow." : `Ripe in ${daysLeft} days.`;
  if (canWater(plot.planting, today)) {
    return {
      action: { type: "water", plotId: plot.id },
      label: `Water ${crop.name} in ${name}`,
      detail: `${ripens} Watering adds one to the harvest.`,
    };
  }
  return {
    action: null,
    label: `${name} — ${crop.name}, watered today`,
    detail: ripens,
  };
}

/**
 * "Acorn, Bramble Berry or Feather" — what a trip here can turn up. Every site
 * happens to pool three materials today; the formatter rather than a hand-rolled
 * join so a site of one or two reads properly if the catalog ever grows one.
 */
const OR_LIST = new Intl.ListFormat("en-GB", { type: "disjunction" });

function listMaterials(siteId: SiteId): string {
  return OR_LIST.format(SITES[siteId].materials.map((id) => ITEMS[id].name));
}

function siteInteraction(state: MeadowmereState, siteId: SiteId): Interaction {
  const { name } = SITES[siteId];
  if (!state.unlockedSiteIds.includes(siteId)) {
    const giver = siteUnlockGiver(siteId);
    return {
      action: null,
      label: `${name} — you don’t know the way yet`,
      // Without this a locked site is a dead end: it is on the map from the
      // first day and nothing says the route through is a neighbour.
      detail:
        giver === null
          ? undefined
          : `${neighboursHere(state).includes(giver) ? NEIGHBOURS[giver].name : "Somebody you haven’t met yet"} will show you the way.`,
    };
  }
  if (!canForage(state, siteId)) {
    return {
      action: null,
      label: `${name} — no forage trips left today`,
      detail: "Your trips come back tomorrow morning.",
    };
  }
  const left = foragesLeft(state);
  return {
    action: { type: "forage", siteId },
    label: `Forage ${name} (${left} ${left === 1 ? "trip" : "trips"} left)`,
    detail: `${listMaterials(siteId)} — gifts, and what quests ask for.`,
  };
}

/**
 * Something to collect when there is, and somebody to pet when there isn't: an
 * animal is never a thing the farmer can only look at.
 */
function animalInteraction(
  state: MeadowmereState,
  animalId: AnimalId,
  today: string,
): Interaction {
  const { name, itemId } = ANIMALS[animalId];
  const days = daysUntilReady(state, animalId, today);
  if (days === 0) {
    return {
      action: { type: "collect", animalId },
      label: `Collect ${ITEMS[itemId].name} from ${name}`,
      detail: "Good for gifts and quests.",
    };
  }
  return {
    action: { type: "pet", who: animalId },
    label: `Pet ${name}`,
    detail: `More to collect ${days === 1 ? "tomorrow" : `in ${days} days`}.`,
  };
}

/**
 * The interaction available on a feature right now. Pure, so the world can ask
 * the same question for the tile the farmer faces and for every feature's
 * button without the two ever disagreeing.
 */
export function interactionFor(
  state: MeadowmereState,
  feature: Feature,
  selectedCropId: CropId | null,
  today: string,
): Interaction {
  switch (feature.kind) {
    case "plot":
      return plotInteraction(state, feature.index, selectedCropId, today);
    case "site":
      return siteInteraction(state, feature.siteId);
    case "cottage":
      return {
        action: { type: "visit", neighbourId: feature.neighbourId },
        label: `Call on ${NEIGHBOURS[feature.neighbourId].name}`,
      };
    case "stall":
      return { action: { type: "shop" }, label: "Browse the seed stall" };
    case "cat":
      return { action: { type: "pet", who: "cat" }, label: "Pet the cat" };
    case "otter":
      return {
        action: { type: "pet", who: "otter" },
        label: "Say hello to the otter",
      };
    case "animal":
      return animalInteraction(state, feature.animalId, today);
    case "keepsake": {
      // Nothing to do with a keepsake but look at it, which is the point: it is
      // there to show how far the farm has come.
      const keepsake = KEEPSAKES[feature.keepsakeId];
      return { action: null, label: keepsake.name, detail: keepsake.remark };
    }
  }
}
