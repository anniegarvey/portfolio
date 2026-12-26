import { describe, expect, it } from "vitest";
import type { Tone } from "@/lib/sound";
import type { SpeciesId } from "./schema";
import {
  growthTones,
  hoseTones,
  plantTones,
  pruneTones,
  TREE_VOICES,
  waterTones,
} from "./sounds";
import { SPECIES_CONFIG } from "./speciesConfig";

const ALL_SPECIES = Object.keys(SPECIES_CONFIG) as SpeciesId[];
const half = () => 0.5;
const start = (tones: Tone[]) => Math.min(...tones.map((t) => t.at));
const end = (tones: Tone[]) => Math.max(...tones.map((t) => t.at + t.dur));

/** Semitones above C, for checking a pitch is in C major pentatonic. */
const pitchClass = (hz: number) =>
  ((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12;

describe("TREE_VOICES", () => {
  it("gives each species a phrase no other species sings", () => {
    const phrases = ALL_SPECIES.map((id) => TREE_VOICES[id].phrase.join());
    expect(new Set(phrases).size).toBe(ALL_SPECIES.length);
  });

  it.each(ALL_SPECIES)("keeps %s in the scale the points chimes use", (id) => {
    const { phrase, growth, root } = TREE_VOICES[id];
    for (const pitch of [...phrase, ...growth, root]) {
      expect([0, 2, 4, 7, 9]).toContain(pitchClass(pitch));
    }
  });

  it.each(ALL_SPECIES)("has %s step up when it grows", (id) => {
    const [low, high] = TREE_VOICES[id].growth;
    expect(high).toBeGreaterThan(low);
  });
});

describe("waterTones", () => {
  it("splashes first, then the tree answers", () => {
    const tones = waterTones("maple", half);
    const [spray] = tones;
    const reply = tones.filter((t) => t.from === TREE_VOICES.maple.phrase[0]);
    expect(spray).toMatchObject({ at: 0, wave: "noise" });
    expect(reply).toHaveLength(1);
    expect(reply[0].at).toBeCloseTo(0.22);
  });
});

describe("hoseTones", () => {
  it("sings each species in turn, in garden order", () => {
    const tones = hoseTones(["oak", "maple"], half);
    const at = (id: SpeciesId) =>
      start(tones.filter((t) => t.from === TREE_VOICES[id].phrase[1]));
    expect(at("oak")).toBeLessThan(at("maple"));
  });

  it("sings a species once however many of it there are", () => {
    expect(hoseTones(["pine", "pine", "pine"], half)).toEqual(
      hoseTones(["pine"], half),
    );
  });
});

describe("pruneTones", () => {
  it.each(ALL_SPECIES)("is a snip and a short note from %s", (id) => {
    const tones = pruneTones(id);
    expect(tones[0]).toMatchObject({ at: 0, wave: "noise" });
    expect(tones.some((t) => t.from === TREE_VOICES[id].phrase[0])).toBe(true);
    expect(end(tones)).toBeLessThan(0.6);
  });
});

describe("plantTones", () => {
  it("pats the soil before the tree's first note", () => {
    const note = plantTones("maple").find(
      (t) => t.from === TREE_VOICES.maple.phrase[0],
    );
    expect(note?.at).toBeCloseTo(0.2);
  });
});

describe("growthTones", () => {
  it("rings longer for a new stage than for another day", () => {
    const day = growthTones([{ speciesId: "pine", newStage: false }]);
    const stage = growthTones([{ speciesId: "pine", newStage: true }]);
    expect(end(stage)).toBeGreaterThan(end(day));
  });

  it("opens a new stage into a chord on the tree's root", () => {
    const pitches = growthTones([{ speciesId: "maple", newStage: true }]).map(
      (t) => t.from,
    );
    const { root } = TREE_VOICES.maple;
    expect(pitches).toEqual(
      expect.arrayContaining([root, root * 1.25, root * 1.5, root * 2]),
    );
  });

  it("sings each species once, a new stage taking the voice", () => {
    const stage = { speciesId: "pine", newStage: true } as const;
    const day = { speciesId: "pine", newStage: false } as const;
    expect(growthTones([day, stage])).toEqual(growthTones([stage]));
    expect(growthTones([stage, day])).toEqual(growthTones([stage]));
  });

  it("starts one species after another", () => {
    const tones = growthTones([
      { speciesId: "oak", newStage: false },
      { speciesId: "maple", newStage: false },
    ]);
    const maple = tones.filter((t) => t.from === TREE_VOICES.maple.growth[0]);
    expect(start(maple)).toBeCloseTo(0.25);
  });

  it("is silent when nothing grew", () => {
    expect(growthTones([])).toEqual([]);
  });
});
