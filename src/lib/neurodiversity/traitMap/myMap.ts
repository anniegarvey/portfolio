import { z } from "zod";
import type { TraitMap } from "./load";
import type { Trait } from "./schema";

/** Where a visitor's map is kept in their browser. It's never sent to us. */
export const MY_MAP_KEY = "trait-map-my-map";

export const SCORES = [0, 1, 2, 3, 4] as const;

/** An optional answer about the trait's effect, which never changes a score. */
export const EFFECTS = {
  helps: "Mostly helps",
  hard: "Mostly gets in the way",
  both: "Both",
  depends: "Depends on the situation",
  neither: "Neither",
};

export type Effect = keyof typeof EFFECTS;

const EFFECT_IDS = Object.keys(EFFECTS) as [Effect, ...Effect[]];

const TraitAnswerSchema = z.object({
  answer: z.union([z.literal(SCORES), z.enum(["not-sure", "skip"])]),
  /** The version of the trait's scale that this answered. */
  scaleVersion: z.int().positive(),
  effect: z.enum(EFFECT_IDS).optional(),
});

/** An answer in words, such as "3 out of 4. Mostly helps." */
export function describeAnswer(answer: TraitAnswer | undefined): string {
  if (!answer) return "Not answered yet.";
  if (answer.answer === "skip") return "Skipped.";
  const score =
    answer.answer === "not-sure" ? "Not sure." : `${answer.answer} out of 4.`;
  if (!answer.effect) return score;
  const effect =
    answer.effect === "both"
      ? "Both helps and gets in the way"
      : EFFECTS[answer.effect];
  return `${score} ${effect}.`;
}

/** Changes the score, and keeps what was said about the effect. */
export function withScore(
  current: TraitAnswer | undefined,
  answer: TraitAnswer["answer"],
  scaleVersion: number,
): TraitAnswer {
  return {
    answer,
    scaleVersion,
    // Skipping a trait skips both questions
    ...(answer !== "skip" && current?.effect && { effect: current.effect }),
  };
}

/** Changes the effect. An empty string takes it away. */
export function withEffect(
  { effect: _old, ...rest }: TraitAnswer,
  effect: Effect | "",
): TraitAnswer {
  return effect ? { ...rest, effect } : rest;
}

/** One person's answers by trait id, described in docs/my-trait-map-file.md. */
const MyMapSchema = z.object({
  /** Goes up if a change means that older code would misread a map. */
  format: z.literal(1),
  answers: z.record(z.string(), TraitAnswerSchema),
});

export type TraitAnswer = z.infer<typeof TraitAnswerSchema>;
export type MyMap = z.infer<typeof MyMapSchema>;

export const EMPTY_MAP: MyMap = { format: 1, answers: {} };

export function countAnswers(map: MyMap): string {
  const count = Object.keys(map.answers).length;
  return count === 1 ? "1 answer" : `${count} answers`;
}

/** Traits renamed before launch, so that maps scored by then keep their answers. */
const RENAMED: Record<string, string> = {
  "body-signals": "body-signal-differences",
  "emotional-empathy": "strong-emotional-empathy",
  "eye-contact": "eye-contact-differences",
  "ordering-and-arranging": "need-for-order",
  "pattern-recognition": "strong-pattern-recognition",
  "sensory-processing": "sensory-processing-differences",
  "social-communication": "social-communication-differences",
};

/** Checks a map from anywhere. Null means it isn't one we can read. */
function readMap(value: unknown): MyMap | null {
  const map = MyMapSchema.safeParse(value).data;
  if (!map) return null;
  const answers = Object.entries(map.answers).map(([id, answer]) => [
    RENAMED[id] ?? id,
    answer,
  ]);
  return { ...map, answers: Object.fromEntries(answers) };
}

/** Reads a saved or exported map. Null means it isn't one we can read. */
export function parseMyMap(text: string): MyMap | null {
  try {
    return readMap(JSON.parse(text));
  } catch {
    return null;
  }
}

/** One letter each in a share link, which has to keep working once it's sent. */
const ANSWER_CODES = { "not-sure": "n", skip: "s" };
const EFFECT_CODES: Record<Effect, string> = {
  helps: "h",
  hard: "g",
  both: "b",
  depends: "d",
  neither: "x",
};

const keyFor = (codes: Record<string, string>, code: string) =>
  Object.keys(codes).find((key) => codes[key] === code);

/** A map as it goes in a share link, such as "1.stimming.3h.misophonia.0". */
export function encodeMyMap(map: MyMap): string {
  const parts = Object.entries(map.answers)
    // Every trait's id is like this, so nothing else could be shown
    .filter(([id]) => /^[a-z\d-]+$/.test(id))
    .map(([id, { answer, effect, scaleVersion }]) => {
      const score = typeof answer === "number" ? answer : ANSWER_CODES[answer];
      const version = scaleVersion === 1 ? "" : scaleVersion;
      return `${id}.${score}${effect ? EFFECT_CODES[effect] : ""}${version}`;
    });
  return [map.format, ...parts].join(".");
}

/** Reads a map from a share link. Null means it isn't one we can read. */
export function decodeMyMap(text: string): MyMap | null {
  const [format, ...parts] = text.split(".");
  const answers: [string, unknown][] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const code = /^([0-4ns])([hgbdx]?)(\d*)$/.exec(parts[i + 1] ?? "");
    if (!code) return null;
    const [, answer, effect, version] = code;
    answers.push([
      parts[i],
      {
        answer: keyFor(ANSWER_CODES, answer) ?? Number(answer),
        effect: keyFor(EFFECT_CODES, effect),
        scaleVersion: Number(version || 1),
      },
    ]);
  }
  return readMap({
    format: Number(format),
    answers: Object.fromEntries(answers),
  });
}

/** The contents of an exported file. */
export function exportMyMap(map: MyMap, date: string): string {
  return JSON.stringify({ ...map, exported: date }, null, 2);
}

/** The part of a trait that scoring needs, to keep the page small. */
export interface ScorableTrait {
  id: string;
  name: string;
  subtitle: string;
  status: Trait["status"];
  scale: { version: number; low: string; mid: string; high: string };
}

export interface ScorableGroup {
  id: string;
  name: string;
  traits: ScorableTrait[];
}

/** Describes the shape of a whole map, so it isn't something to score. */
const SHAPE_OF_A_MAP = "spiky-profile";

/** Everything a visitor can score, by domain, then the related experiences. */
export function scorableTraits({ domains, traits }: TraitMap): ScorableGroup[] {
  const inDomain = (domain: string | undefined) =>
    traits
      .filter((trait) => trait.domain === domain && trait.id !== SHAPE_OF_A_MAP)
      .flatMap(({ id, name, subtitle, status, scale }) => {
        if (!scale) return [];
        const { version, low, mid, high } = scale;
        return {
          id,
          name,
          subtitle,
          status,
          scale: { version, low, mid, high },
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  return [
    ...domains.map(({ id, name }) => ({ id, name, traits: inDomain(id) })),
    {
      id: "related-experiences",
      name: "Related experiences",
      traits: inDomain(undefined),
    },
  ].filter((group) => group.traits.length > 0);
}
