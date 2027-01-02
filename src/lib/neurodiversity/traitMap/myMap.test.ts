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
import { SHARE_ORDER } from "./shareOrder";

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
  const letter = (id: string, text: string) =>
    `1${"A".repeat(SHARE_ORDER.indexOf(id))}${text}`;

  it("has a letter for each trait, up to the last one answered", () => {
    const answers = { stimming: MAP.answers.stimming };
    expect(encodeMyMap({ format: 1, answers })).toBe(letter("stimming", "I"));
    expect(decodeMyMap(encodeMyMap(MAP))).toEqual(MAP);
  });

  // People's links rely on these letters, so they can't change
  it.each([
    ["B", { answer: 0 }],
    ["F", { answer: 4 }],
    ["G", { answer: "not-sure" }],
    ["H", { answer: "skip" }],
    ["I", { answer: 0, effect: "helps" }],
    ["T", { answer: 4, effect: "hard" }],
    ["a", { answer: 4, effect: "both" }],
    ["h", { answer: 4, effect: "depends" }],
    ["p", { answer: "not-sure", effect: "neither" }],
  ] as const)("keeps %s meaning %j", (code, given) => {
    const answers = { stimming: { ...given, scaleVersion: 1 } };
    expect(encodeMyMap({ format: 1, answers })).toBe(letter("stimming", code));
    expect(decodeMyMap(letter("stimming", code))?.answers).toEqual(answers);
    expect(decodeMyMap(letter("stimming", `${code}12`))?.answers).toEqual({
      stimming: { ...given, scaleVersion: 12 },
    });
  });

  it("can be empty, and leaves out traits the site doesn't know", () => {
    const odd = { unheard: { answer: 1, scaleVersion: 1 } } as const;
    expect(encodeMyMap({ format: 1, answers: odd })).toBe("1");
    expect(decodeMyMap("1")).toEqual(EMPTY_MAP);
    expect(decodeMyMap(`1${"A".repeat(SHARE_ORDER.length)}B`)).toEqual(
      EMPTY_MAP,
    );
  });

  it("stays short enough for any app when everything is answered", () => {
    const answers = Object.fromEntries(
      SHARE_ORDER.map((id) => [
        id,
        { answer: 4, effect: "both", scaleVersion: 2 } as const,
      ]),
    );
    expect(encodeMyMap({ format: 1, answers }).length).toBeLessThan(1000);
  });

  it.each(["", "2B", "1.", "1z", "12", "hello"])("refuses %j", (text) =>
    expect(decodeMyMap(text)).toBeNull());

  it("has a place for every trait that can be scored, and only one", () => {
    const ids = scorableTraits(loadTraitMap()).flatMap(({ traits }) =>
      traits.map(({ id }) => id),
    );
    // A new trait goes at the end of shareOrder.ts
    expect([...SHARE_ORDER].sort()).toEqual(ids.sort());
    expect(new Set(SHARE_ORDER).size).toBe(SHARE_ORDER.length);
  });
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
