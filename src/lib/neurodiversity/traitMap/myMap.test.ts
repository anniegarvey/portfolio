import { describe, expect, it } from "vitest";
import { loadTraitMap } from "./load";
import {
  decodeMyMap,
  EMPTY_MAP,
  encodeMyMap,
  exportMyMap,
  type MyMap,
  parseMyMap,
  scorableTraits,
} from "./myMap";

const MAP: MyMap = {
  format: 1,
  answers: {
    stimming: { answer: 0, scaleVersion: 1, effect: "helps" },
    masking: { answer: "not-sure", scaleVersion: 2 },
    "eye-contact-differences": { answer: "skip", scaleVersion: 1 },
  },
};

const withAnswer = (answer: object) =>
  JSON.stringify({ format: 1, answers: { stimming: answer } });

describe("a map file", () => {
  it("comes back the same after an export and import", () => {
    const text = exportMyMap(MAP, "2026-12-29");
    expect(JSON.parse(text).exported).toBe("2026-12-29");
    expect(parseMyMap(text)).toEqual(MAP);
  });

  it("keeps answers to traits that were renamed before launch", () => {
    const answer = { answer: 3, scaleVersion: 1 };
    const old = { format: 1, answers: { "ordering-and-arranging": answer } };
    expect(parseMyMap(JSON.stringify(old))?.answers).toEqual({
      "need-for-order": answer,
    });
  });

  it("can be empty", () => {
    expect(parseMyMap(exportMyMap(EMPTY_MAP, "2026-12-29"))).toEqual(EMPTY_MAP);
  });

  it.each([
    ["text that isn't JSON", "hello"],
    ["another app's file", JSON.stringify({ version: "10.0.0", data: {} })],
    ["a later format", JSON.stringify({ ...MAP, format: 2 })],
    ["a score over 4", withAnswer({ answer: 5, scaleVersion: 1 })],
    ["a score between two", withAnswer({ answer: 1.5, scaleVersion: 1 })],
    ["no scale version", withAnswer({ answer: 1 })],
    [
      "an unknown effect",
      withAnswer({ answer: 1, scaleVersion: 1, effect: "superpower" }),
    ],
  ])("isn't read when it's %s", (_reason, text) => {
    expect(parseMyMap(text)).toBeNull();
  });
});

describe("a share link", () => {
  it("holds the whole map in a few letters", () => {
    const text = encodeMyMap(MAP);
    expect(text).toBe("1.stimming.0h.masking.n2.eye-contact-differences.s");
    expect(decodeMyMap(text)).toEqual(MAP);
  });

  it("keeps every score and effect", () => {
    for (const answer of [0, 1, 2, 3, 4, "not-sure"] as const) {
      for (const effect of [
        "helps",
        "hard",
        "both",
        "depends",
        "neither",
      ] as const) {
        const map: MyMap = {
          format: 1,
          answers: { stimming: { answer, effect, scaleVersion: 12 } },
        };
        expect(decodeMyMap(encodeMyMap(map))).toEqual(map);
      }
    }
  });

  it("can be empty, and leaves out what no trait could be called", () => {
    const odd = { "a.b": { answer: 1, scaleVersion: 1 } } as const;
    expect(encodeMyMap({ format: 1, answers: odd })).toBe("1");
    expect(decodeMyMap("1")).toEqual(EMPTY_MAP);
  });

  it("knows traits by their old names too", () => {
    expect(decodeMyMap("1.eye-contact.2")?.answers).toHaveProperty(
      "eye-contact-differences",
    );
  });

  it.each([
    "",
    "2.stimming.3",
    "1.stimming",
    "1.stimming.5",
    "1.stimming.30",
    "hello",
  ])("refuses %j", (text) => expect(decodeMyMap(text)).toBeNull());
});

describe("scorableTraits", () => {
  const map = loadTraitMap();
  const groups = scorableTraits(map);
  const ids = groups.flatMap(({ traits }) => traits.map(({ id }) => id));

  it("has every trait with a scale, apart from Spiky Profile", () => {
    const scaled = map.traits.filter(({ scale }) => scale).map(({ id }) => id);
    expect([...ids, "spiky-profile"].sort()).toEqual(scaled.sort());
  });

  it("puts related experiences in their own group, last", () => {
    const last = groups.at(-1);
    expect(last?.id).toBe("related-experiences");
    expect(last?.traits.map(({ id }) => id)).toEqual(
      expect.arrayContaining(["masking", "social-anxiety"]),
    );
  });

  it("lists traits by name within a domain", () => {
    for (const { traits } of groups) {
      const names = traits.map(({ name }) => name);
      expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)));
    }
  });
});

// Saved maps remember which version of a scale they answered, so a change of
// meaning that keeps its version would leave old answers looking current
it("no scale has changed since its version was last recorded", () => {
  const scales = loadTraitMap().traits.flatMap(({ id, scale }) =>
    scale
      ? `${id}, version ${scale.version}\n  0: ${scale.low}\n  2: ${scale.mid}\n  4: ${scale.high}`
      : [],
  );
  expect(
    scales,
    "A trait's scale changed. If its meaning changed too, raise its `version`, so people are asked whether their answer still fits. Then record it with `pnpm vitest run src/lib/neurodiversity/traitMap/myMap.test.ts -u`.",
  ).toMatchSnapshot();
});
