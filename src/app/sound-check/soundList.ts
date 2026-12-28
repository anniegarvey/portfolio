import { FLIGHT_MS } from "@/components/glade/TameCelebration/timing";
import type { SpeciesId as TreeSpeciesId } from "@/lib/bonsai/schema";
import * as bonsai from "@/lib/bonsai/sounds";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";
import { SPECIES } from "@/lib/glade/catalog";
import type { SpeciesId } from "@/lib/glade/schema";
import * as glade from "@/lib/glade/sounds";
import { ALL_ANIMAL_IDS, NEIGHBOURS } from "@/lib/meadowmere/catalog";
import type { NeighbourId } from "@/lib/meadowmere/schema";
import * as meadowmere from "@/lib/meadowmere/sounds";
import * as points from "@/lib/points/sounds";

// Every game sound, played through the same functions the games call, so the
// sound check page plays exactly what ships. Add a sound's play function here
// when you add it; soundList.test.ts fails if one is missing.

/**
 * A reward's coins landing as they do in the app: one note each, about
 * 30ms apart (the particles' stagger), and a chord after a big one.
 */
function playLanding(count: number) {
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      points.playLandSound(i, count);
      if (i === count - 1 && count >= points.BIG_WIN_POINTS)
        points.playBigWinSound();
    }, i * 30);
  }
}

export interface SoundEntry {
  label: string;
  play: () => void;
}

export interface SoundGroup {
  name: string;
  sounds: SoundEntry[];
}

const speciesIds = Object.keys(SPECIES) as SpeciesId[];
const treeIds = Object.keys(SPECIES_CONFIG) as TreeSpeciesId[];
const neighbourIds = Object.keys(NEIGHBOURS) as NeighbourId[];

export const SOUND_GROUPS: SoundGroup[] = [
  {
    name: "Glade creatures",
    sounds: speciesIds.map((id) => ({
      label: SPECIES[id].name,
      play: () => glade.playCreatureSound(id),
    })),
  },
  {
    name: "Glade rewards",
    sounds: [
      {
        label: "Trust chime, a quarter of the way",
        play: () => glade.playTrustSound(true, 0.25),
      },
      {
        label: "Trust chime, nearly tame",
        play: () => glade.playTrustSound(true, 0.9),
      },
      {
        label: "Near miss",
        play: () => glade.playTrustSound(false, 0),
      },
      { label: "Tamed", play: () => glade.playTameSound(FLIGHT_MS / 1000) },
      { label: "Cooked", play: glade.playCookSound },
      { label: "Bought", play: glade.playBuySound },
      { label: "Lesson", play: glade.playLessonSound },
      { label: "Friendship level up", play: glade.playFriendshipSound },
    ],
  },
  {
    name: "Meadowmere farm",
    sounds: [
      { label: "Sow", play: meadowmere.playSowSound },
      { label: "Water", play: meadowmere.playWaterSound },
      {
        label: "Harvest (tap again quickly to climb)",
        play: meadowmere.playHarvestSound,
      },
      {
        label: "Forage (tap again quickly to climb)",
        play: meadowmere.playForageSound,
      },
      { label: "Nothing found", play: meadowmere.playNothingSound },
      ...meadowmere.CAT_SOUNDS.map((_, pets) => ({
        label: `Cat, pet ${pets + 1}`,
        play: () => meadowmere.playCatSound(pets),
      })),
      { label: "The otter", play: () => meadowmere.playOtterSound() },
      ...ALL_ANIMAL_IDS.flatMap((id) => [
        { label: `The ${id}`, play: () => meadowmere.playAnimalSound(id) },
        {
          label: `Collect from the ${id}`,
          play: () => meadowmere.playCollectSound(id),
        },
      ]),
    ],
  },
  {
    name: "Meadowmere village",
    sounds: [
      ...neighbourIds.map((id) => ({
        label: `${NEIGHBOURS[id].name}'s door`,
        play: () => meadowmere.playDoorSound(id),
      })),
      { label: "Shop bell", play: meadowmere.playShopSound },
      { label: "Seed bought", play: meadowmere.playBuySound },
      {
        label: "Gift accepted",
        play: () => meadowmere.playGiftSound(false, false),
      },
      {
        label: "Gift loved",
        play: () => meadowmere.playGiftSound(true, false),
      },
      {
        label: "Friendship up",
        play: () => meadowmere.playGiftSound(true, true),
      },
      { label: "Quest done", play: meadowmere.playQuestSound },
      { label: "Errand done", play: meadowmere.playErrandSound },
      { label: "Morning", play: meadowmere.playMorningSound },
    ],
  },
  {
    name: "Bonsai trees, watered",
    sounds: treeIds.map((id) => ({
      label: SPECIES_CONFIG[id].label,
      play: () => bonsai.playWaterSound(id),
    })),
  },
  {
    name: "Bonsai garden",
    sounds: [
      {
        label: "Hose, every species",
        play: () => bonsai.playHoseSound(treeIds),
      },
      { label: "Prune", play: () => bonsai.playPruneSound("maple") },
      { label: "Plant", play: () => bonsai.playPlantSound("maple") },
      ...treeIds.flatMap((speciesId) => [
        {
          label: `${SPECIES_CONFIG[speciesId].label} grows a day`,
          play: () => bonsai.playGrowthSound([{ speciesId, newStage: false }]),
        },
        {
          label: `${SPECIES_CONFIG[speciesId].label} reaches a new stage`,
          play: () => bonsai.playGrowthSound([{ speciesId, newStage: true }]),
        },
      ]),
    ],
  },
  {
    name: "Points",
    sounds: [
      { label: "Collect", play: points.playCollectSound },
      { label: "One coin lands", play: () => points.playLandSound() },
      { label: "+6 lands", play: () => playLanding(6) },
      { label: "+40 lands", play: () => playLanding(40) },
      { label: "Big win chord", play: points.playBigWinSound },
    ],
  },
];
