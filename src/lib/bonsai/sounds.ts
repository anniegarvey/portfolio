import { play, type Tone } from "@/lib/sound";
import type { SpeciesId } from "./schema";

/**
 * Bonsai's sounds: "singing trees". A little water or a soft snip, then the
 * tree answers in its species' own instrument. Every note is in C major
 * pentatonic, like the points chimes, so trees heard together blend.
 */

const NOTE = {
  g3: 196,
  c4: 262,
  e4: 330,
  g4: 392,
  a4: 440,
  c5: 523,
  d5: 587,
  e5: 659,
  g5: 784,
  a5: 880,
  c6: 1047,
  e6: 1319,
  g6: 1568,
};

interface Voice {
  /** The phrase the tree answers with when watered. */
  phrase: [number, number, number];
  /** The pair of notes, stepping up, it sings when it grows. */
  growth: [number, number];
  /** The root of the chord it opens into on reaching a new stage. */
  root: number;
  /** One note on the instrument; `length` stretches how long it rings. */
  note: (at: number, pitch: number, length: number) => Tone[];
}

export const TREE_VOICES: Record<SpeciesId, Voice> = {
  // A wooden flute: a breath, then a tone that wavers a little.
  pine: {
    phrase: [NOTE.g4, NOTE.a4, NOTE.d5],
    growth: [NOTE.g4, NOTE.d5],
    root: NOTE.c5,
    note: (at, f, length) => [
      {
        at,
        dur: 0.55 * length,
        from: f,
        wave: "sine",
        gain: 0.11,
        attack: 0.07,
        vibrato: 5,
        vibratoDepth: 0.006,
      },
      {
        at,
        dur: 0.3 * length,
        from: f * 2,
        wave: "noise",
        gain: 0.05,
        attack: 0.05,
        q: 4,
      },
    ],
  },
  // A marimba: a round bar with a quick knock two octaves up.
  maple: {
    phrase: [NOTE.c5, NOTE.e5, NOTE.g5],
    growth: [NOTE.c5, NOTE.g5],
    root: NOTE.c5,
    note: (at, f, length) => [
      {
        at,
        dur: 0.45 * length,
        from: f,
        wave: "sine",
        gain: 0.15,
        attack: 0.003,
      },
      { at, dur: 0.08, from: f * 4, wave: "sine", gain: 0.05, attack: 0.002 },
    ],
  },
  // Small bells: the uneven overtone is what makes metal of it.
  "cherry-blossom": {
    phrase: [NOTE.e6, NOTE.c6, NOTE.g6],
    growth: [NOTE.e6, NOTE.g6],
    root: NOTE.c6,
    note: (at, f, length) => [
      {
        at,
        dur: 1.1 * length,
        from: f,
        wave: "sine",
        gain: 0.06,
        attack: 0.003,
      },
      {
        at,
        dur: 0.5 * length,
        from: f * 2.76,
        wave: "sine",
        gain: 0.018,
        attack: 0.002,
      },
    ],
  },
  // A thumb piano: a plucked tine with a tiny metallic tick.
  juniper: {
    phrase: [NOTE.d5, NOTE.g4, NOTE.a4],
    growth: [NOTE.d5, NOTE.a5],
    root: NOTE.c5,
    note: (at, f, length) => [
      {
        at,
        dur: 0.6 * length,
        from: f,
        wave: "triangle",
        gain: 0.12,
        attack: 0.002,
      },
      { at, dur: 0.06, from: f * 5.4, wave: "sine", gain: 0.04, attack: 0.002 },
    ],
  },
  // A cello: slow to speak, low and warm.
  oak: {
    phrase: [NOTE.c4, NOTE.g3, NOTE.c4],
    growth: [NOTE.c4, NOTE.g4],
    root: NOTE.c4,
    note: (at, f, length) => [
      {
        at,
        dur: 0.75 * length,
        from: f,
        wave: "sawtooth",
        filter: f * 2.5,
        q: 0.7,
        gain: 0.15,
        attack: 0.09,
        vibrato: 5,
        vibratoDepth: 0.006,
      },
    ],
  },
  // A harp, its phrase falling like the flowers do.
  wisteria: {
    phrase: [NOTE.a5, NOTE.e5, NOTE.c5],
    growth: [NOTE.a5, NOTE.e6],
    root: NOTE.c5,
    note: (at, f, length) => [
      {
        at,
        dur: 1.2 * length,
        from: f,
        wave: "triangle",
        gain: 0.085,
        attack: 0.004,
      },
      {
        at,
        dur: 0.6 * length,
        from: f * 2,
        wave: "sine",
        gain: 0.03,
        attack: 0.004,
      },
    ],
  },
  // A soft horn, brightening as it swells.
  "flame-tree": {
    phrase: [NOTE.c4, NOTE.g4, NOTE.e4],
    growth: [NOTE.c4, NOTE.g4],
    root: NOTE.c4,
    note: (at, f, length) => [
      {
        at,
        dur: 0.6 * length,
        from: f,
        wave: "triangle",
        gain: 0.12,
        attack: 0.06,
      },
      {
        at,
        dur: 0.5 * length,
        from: f,
        wave: "sawtooth",
        filter: f * 2,
        filterTo: f * 3,
        gain: 0.06,
        attack: 0.08,
      },
    ],
  },
};

// ─── Pieces ───────────────────────────────────────────────────────────────────

/** Shifts a sound later by `by` seconds, optionally softening it. */
const after = (by: number, tones: Tone[], volume = 1): Tone[] =>
  tones.map((tone) => ({
    ...tone,
    at: tone.at + by,
    gain: (tone.gain ?? 0.08) * volume,
  }));

/** Water falling: a hush of spray with droplets plinking through it. */
function patter(
  length: number,
  drops: number,
  gain: number,
  random: () => number,
): Tone[] {
  return [
    {
      at: 0,
      dur: length,
      from: 2600,
      to: 1500,
      wave: "noise",
      gain: gain * 0.55,
      attack: length * 0.3,
      q: 0.5,
    },
    ...Array.from({ length: drops }, (_, i): Tone => {
      const from = 600 + random() * 900;
      return {
        at: (i / drops) * length * 0.85 + random() * 0.04,
        dur: 0.07,
        from,
        to: from * 1.8,
        wave: "sine",
        gain: gain * (0.5 + random() * 0.7),
      };
    }),
  ];
}

/** Two blades passing, then meeting. */
const SNIP: Tone[] = [
  {
    at: 0,
    dur: 0.05,
    from: 5200,
    to: 7000,
    wave: "noise",
    gain: 0.08,
    attack: 0.004,
    q: 2,
  },
  {
    at: 0.09,
    dur: 0.06,
    from: 3400,
    to: 2400,
    wave: "noise",
    gain: 0.12,
    attack: 0.002,
    q: 2,
  },
];

/** Soil pressed down around the roots. */
const PAT: Tone[] = [
  { at: 0, dur: 0.09, from: 170, to: 95, wave: "triangle", gain: 0.14 },
  { at: 0, dur: 0.12, from: 500, to: 300, wave: "noise", gain: 0.08, q: 0.8 },
];

function phrase(speciesId: SpeciesId, gap: number): Tone[] {
  const voice = TREE_VOICES[speciesId];
  return voice.phrase.flatMap((pitch, i) =>
    voice.note(i * gap, pitch, i === 2 ? 1.4 : 1),
  );
}

// ─── The sounds ───────────────────────────────────────────────────────────────

/** One tree watered: a splash, and the tree's phrase in reply. */
export function waterTones(
  speciesId: SpeciesId,
  random: () => number = Math.random,
): Tone[] {
  return [
    ...patter(0.4, 5, 0.03, random),
    ...after(0.22, phrase(speciesId, 0.17)),
  ];
}

/**
 * The hose: a longer spray, and the garden singing in turn. One phrase per
 * species however many trees there are, so a full garden stays a short tune.
 */
export function hoseTones(
  speciesIds: SpeciesId[],
  random: () => number = Math.random,
): Tone[] {
  return [
    ...patter(1.2, 12, 0.025, random),
    ...[...new Set(speciesIds)].flatMap((id, i) =>
      after(0.2 + i * 0.42, phrase(id, 0.14)),
    ),
  ];
}

/** A snip, and a short note from the tree. */
export function pruneTones(speciesId: SpeciesId): Tone[] {
  const voice = TREE_VOICES[speciesId];
  return [...SNIP, ...voice.note(0.1, voice.phrase[0], 0.35)];
}

/** Soil patted down, then the new tree's first note. */
export function plantTones(speciesId: SpeciesId): Tone[] {
  const voice = TREE_VOICES[speciesId];
  return [...PAT, ...voice.note(0.2, voice.phrase[0], 1.3)];
}

export interface Growth {
  speciesId: SpeciesId;
  /** Whether the growth carried the tree into a new growth stage. */
  newStage: boolean;
}

/** Seconds between one species' growth starting and the next one's. */
const GROWTH_GAP = 0.25;

function growthOf({ speciesId, newStage }: Growth): Tone[] {
  const voice = TREE_VOICES[speciesId];
  if (!newStage) {
    const [low, high] = voice.growth;
    return [...voice.note(0, low, 0.8), ...voice.note(0.18, high, 1.3)];
  }
  // The tree's phrase, opening out into a soft major chord.
  const chord = [1, 1.25, 1.5, 2].flatMap((ratio, i) =>
    voice.note(i * 0.05, voice.root * ratio, 1.7),
  );
  return [...phrase(speciesId, 0.17), ...after(0.62, chord, 0.5)];
}

/**
 * Trees growing: two rising notes each, or a phrase and a chord for one that
 * reached a new stage. One voice per species, with a new stage taking it.
 */
export function growthTones(growths: Growth[]): Tone[] {
  const bySpecies = new Map<SpeciesId, Growth>();
  for (const growth of growths) {
    if (growth.newStage || !bySpecies.has(growth.speciesId)) {
      bySpecies.set(growth.speciesId, growth);
    }
  }
  return [...bySpecies.values()].flatMap((growth, i) =>
    after(i * GROWTH_GAP, growthOf(growth)),
  );
}

// ─── Playing ──────────────────────────────────────────────────────────────────

export const playWaterSound = (speciesId: SpeciesId) =>
  play(waterTones(speciesId), { echo: true });

export const playHoseSound = (speciesIds: SpeciesId[]) =>
  play(hoseTones(speciesIds), { echo: true });

export const playPruneSound = (speciesId: SpeciesId) =>
  play(pruneTones(speciesId));

export const playPlantSound = (speciesId: SpeciesId) =>
  play(plantTones(speciesId), { echo: true });

export const playGrowthSound = (growths: Growth[]) =>
  play(growthTones(growths), { echo: true });
