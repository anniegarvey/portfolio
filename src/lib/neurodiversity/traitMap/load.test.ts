import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { stringify } from "yaml";
import { loadTraitMap } from "./load";

const DRAFT = {
  id: "humming",
  name: "Humming",
  subtitle: "Making a tune without words",
  kind: "trait",
  names: [{ term: "droning" }],
  domain: "sensory",
  star: 1,
  neurotypes: [{ id: "adhd", evidence: "reported" }],
  scale: { version: 1, low: "Never", mid: "Often", high: "Always" },
  examples: [{ text: "Humming at the bus stop", level: "mid" }],
  can_help: [{ text: "Feeling cheerful", when: "nobody minds" }],
  can_be_hard: [],
  status: "draft",
  to_check: ["Is whistling separate?"],
};

const REVIEWED = {
  ...DRAFT,
  names: [{ term: "droning", used_by: "community", sources: ["read-2020"] }],
  neurotypes: [{ id: "adhd", evidence: "reported", sources: ["read-2020"] }],
  scale: { ...DRAFT.scale, sources: ["read-2020"] },
  can_help: [{ text: "Feeling cheerful", sources: ["read-2020"] }],
  status: "reviewed",
  last_reviewed: "2026-12-24",
};

describe("the real trait map data", () => {
  it("has no problems", () => {
    expect(() => loadTraitMap()).not.toThrow();
  });

  // No rule can spot a skill, so this makes whoever adds or renames a trait look
  it("every name and id has been checked to be a trait, not a skill", () => {
    const names = loadTraitMap().traits.map(({ id, name }) => `${id}: ${name}`);
    expect(
      names,
      'A trait\'s name or id is new. Both must say what stands out about the person, not name a skill that everyone has: "Trouble Finding Words", not "Finding Words". See Trait in CONTEXT.md. Once they do, record it with `pnpm vitest run src/lib/neurodiversity/traitMap/load.test.ts -u`.',
    ).toMatchSnapshot();
  });

  it("never includes the hidden notes to check", () => {
    expect(JSON.stringify(loadTraitMap())).not.toContain("to_check");
  });
});

describe("loadTraitMap", () => {
  let dir: string;

  const write = (file: string, text: string) =>
    writeFileSync(path.join(dir, file), text);
  const writeTrait = (trait: object, file = "humming.md") =>
    write(`traits/${file}`, `---\n${stringify(trait)}---\n\nA low tune.\n`);

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "trait-map-"));
    cpSync("data/trait-map", dir, {
      recursive: true,
      filter: (file) => !file.endsWith(".md"),
    });
    write("connections.yaml", "[]");
    write("strategies.yaml", "[]");
    write(
      "sources.yaml",
      stringify([
        {
          id: "read-2020",
          citation: "Read 2020",
          type: "peer-reviewed",
          date_checked: "2026-12-24",
        },
        { id: "lead-2021", citation: "Lead 2021", type: "peer-reviewed" },
      ]),
    );
  });

  afterEach(() => rmSync(dir, { recursive: true }));

  it("reads a draft, with its description and without its notes", () => {
    writeTrait(DRAFT);
    const { traits } = loadTraitMap(dir);
    expect(traits).toHaveLength(1);
    expect(traits[0]).toMatchObject({
      id: "humming",
      description: "A low tune.",
      examples: [{ kind: "illustrative", level: "mid" }],
    });
    expect(traits[0]).not.toHaveProperty("to_check");
  });

  it("accepts a reviewed trait whose claims all have checked sources", () => {
    writeTrait(REVIEWED);
    expect(loadTraitMap(dir).traits[0].status).toBe("reviewed");
  });

  it("fills in a shared strategy, with its caveat and sources", () => {
    write(
      "strategies.yaml",
      stringify([
        {
          id: "tea",
          text: "Tea",
          caveat: "It can keep you awake",
          sources: ["read-2020", "lead-2021"],
        },
      ]),
    );
    const own = { text: "Humming quietly" };
    const shared = { shared: "tea", when: "it's cold", sources: ["read-2020"] };
    writeTrait({ ...DRAFT, strategies: [own, shared] });
    expect(loadTraitMap(dir).traits[0].strategies).toEqual([
      { text: "Humming quietly", sources: [] },
      {
        text: "Tea",
        when: "it's cold",
        caveat: "It can keep you awake",
        sources: ["read-2020", "lead-2021"],
      },
    ]);
  });

  it.each([
    [
      "an unknown source",
      { caveat: "Hot", sources: ["nobody-1999"] },
      'strategies.yaml: unknown source "nobody-1999"',
    ],
    ["a caveat without a source", { caveat: "Hot" }, "A caveat must have"],
  ])("rejects a shared strategy with %s", (_, change, message) => {
    writeTrait(DRAFT);
    write(
      "strategies.yaml",
      stringify([{ id: "tea", text: "Tea", ...change }]),
    );
    expect(() => loadTraitMap(dir)).toThrow(message);
  });

  it("accepts an overview without a scale", () => {
    writeTrait({ ...DRAFT, kind: "overview", scale: undefined });
    expect(loadTraitMap(dir).traits[0].kind).toBe("overview");
  });

  it("accepts a reviewed overview with nothing it helps or makes hard", () => {
    const overview = { kind: "overview", scale: undefined, can_help: [] };
    writeTrait({ ...REVIEWED, ...overview });
    expect(loadTraitMap(dir).traits[0].can_help).toEqual([]);
  });

  it("accepts a related experience without a domain", () => {
    writeTrait({ ...DRAFT, kind: "related-experience", domain: undefined });
    expect(loadTraitMap(dir).traits[0].domain).toBeUndefined();
  });

  it("accepts a diagnostic link that cites its criteria", () => {
    const link = { id: "adhd", evidence: "diagnostic", criteria: ["A2a"] };
    writeTrait({ ...DRAFT, neurotypes: [link] });
    expect(loadTraitMap(dir).traits[0].neurotypes[0].criteria).toEqual(["A2a"]);
  });

  it.each([
    ["no subtitle", { subtitle: undefined }, "subtitle"],
    ["an id with spaces", { id: "loud humming" }, "id: Use lowercase"],
    ["a personal score", { my_score: 3 }, "my_score"],
    ["a strength label", { strength: true }, "strength"],
    ["no list of ways it can help", { can_help: undefined }, "can_help"],
    [
      "no list of ways it can be hard",
      { can_be_hard: undefined },
      "can_be_hard",
    ],
    [
      "an unknown source for a way it can be hard",
      { can_be_hard: [{ text: "Sore throat", sources: ["nobody-1999"] }] },
      'unknown source "nobody-1999"',
    ],
    [
      "an unknown shared strategy",
      { strategies: [{ shared: "tee" }] },
      'unknown strategy "tee"',
    ],
    ["a strategy with no text", { strategies: [{}] }, "needs either text or"],
    [
      "a strategy that's shared and has its own text",
      { strategies: [{ shared: "exercise", text: "Running" }] },
      "needs either text or",
    ],
    ["no scale", { scale: undefined }, "scale: Everything except"],
    ["no domain", { domain: undefined }, "domain: Everything except"],
    ["no place on the constellation", { star: undefined }, "star: Everything"],
    ["a scored overview", { kind: "overview" }, "scale: An overview"],
    ["an unknown domain", { domain: "musical" }, 'unknown domain "musical"'],
    [
      "an unknown neurotype",
      { neurotypes: [{ id: "adh", evidence: "reported" }] },
      'unknown neurotype "adh"',
    ],
    [
      "an example for an unknown neurotype",
      { examples: [{ text: "Humming", neurotypes: ["autsim"] }] },
      'unknown neurotype "autsim"',
    ],
    [
      "a diagnostic link without criteria",
      { neurotypes: [{ id: "adhd", evidence: "diagnostic" }] },
      "must cite its criteria",
    ],
    [
      "an evidence level that isn't one",
      { neurotypes: [{ id: "adhd", evidence: "to check" }] },
      "neurotypes.0.evidence",
    ],
    [
      "a lived-experience example without a source",
      { examples: [{ text: "I hum", kind: "lived-experience" }] },
      "must have a source",
    ],
    [
      "an example with an unknown source",
      { examples: [{ text: "I hum", source: "nobody-1999" }] },
      'unknown source "nobody-1999"',
    ],
  ])("rejects a trait with %s", (_, change, message) => {
    writeTrait({ ...DRAFT, ...change });
    expect(() => loadTraitMap(dir)).toThrow(message);
  });

  it.each([
    ["the date", { last_reviewed: undefined }, "last_reviewed"],
    ["a neurotype source", { neurotypes: DRAFT.neurotypes }, "neurotypes.0"],
    ["a scale source", { scale: DRAFT.scale }, "scale: A reviewed"],
    [
      "a name source",
      { names: [{ term: "droning", used_by: "community" }] },
      "names.0: A reviewed",
    ],
    [
      "who uses a name",
      { names: [{ term: "droning", sources: ["read-2020"] }] },
      "names.0.used_by",
    ],
    ["any way it helps or is hard", { can_help: [] }, "can_help: A reviewed"],
    ["a source for how it helps", { can_help: DRAFT.can_help }, "can_help.0"],
    [
      "a source for how it's hard",
      { can_be_hard: [{ text: "Sore throat" }] },
      "can_be_hard.0",
    ],
    [
      "a source for a strategy",
      { strategies: [{ text: "Humming quietly" }] },
      "strategies.0",
    ],
    [
      "a checked source for a strategy",
      { strategies: [{ text: "Humming quietly", sources: ["lead-2021"] }] },
      `source "lead-2021" hasn't been checked`,
    ],
    [
      "a checked source for how it helps",
      { can_help: [{ text: "Feeling cheerful", sources: ["lead-2021"] }] },
      `source "lead-2021" hasn't been checked`,
    ],
    [
      "a checked source",
      { scale: { ...DRAFT.scale, sources: ["lead-2021"] } },
      `source "lead-2021" hasn't been checked`,
    ],
  ])("rejects a reviewed trait missing %s", (_, change, message) => {
    writeTrait({ ...REVIEWED, ...change });
    expect(() => loadTraitMap(dir)).toThrow(message);
  });

  it("lets a draft cite a source that hasn't been checked", () => {
    writeTrait({
      ...DRAFT,
      scale: { ...DRAFT.scale, sources: ["lead-2021"] },
    });
    expect(() => loadTraitMap(dir)).not.toThrow();
  });

  it("rejects a file whose name isn't its id", () => {
    writeTrait(DRAFT, "hums.md");
    expect(() => loadTraitMap(dir)).toThrow("should be named humming.md");
  });

  it("rejects a file without details at the top", () => {
    write("traits/humming.md", "Just a description");
    expect(() => loadTraitMap(dir)).toThrow("traits/humming.md: must start");
  });

  it("rejects two traits in the same place", () => {
    writeTrait(DRAFT);
    writeTrait({ ...DRAFT, id: "whistling" }, "whistling.md");
    expect(() => loadTraitMap(dir)).toThrow(
      "traits/whistling.md: another trait in its domain is star 1",
    );
    writeTrait(
      { ...DRAFT, id: "whistling", domain: "attention" },
      "whistling.md",
    );
    expect(() => loadTraitMap(dir)).not.toThrow();
  });

  it("rejects two domains in the same seat", () => {
    write(
      "domains.yaml",
      stringify([
        { id: "sensory", name: "Sensory", seat: 2 },
        { id: "attention", name: "Attention", seat: 2 },
      ]),
    );
    expect(() => loadTraitMap(dir)).toThrow(
      "domains.yaml: more than one domain has seat 2",
    );
  });

  it("rejects an id listed twice", () => {
    const domain = { id: "sensory", name: "Sensory", seat: 0 };
    write("domains.yaml", stringify([domain, domain]));
    expect(() => loadTraitMap(dir)).toThrow('"sensory" is listed twice');
  });

  describe("connections", () => {
    const writeConnections = (...connections: object[]) =>
      write("connections.yaml", stringify(connections));

    beforeEach(() => {
      writeTrait(DRAFT);
      writeTrait({ ...DRAFT, id: "whistling", star: 2 }, "whistling.md");
    });

    it("reads them", () => {
      const feeds = {
        traits: ["whistling", "humming"],
        kind: "feeds-into",
        sources: ["read-2020"],
      };
      writeConnections(feeds);
      expect(loadTraitMap(dir).connections).toEqual([feeds]);
    });

    it.each([
      [
        "an unknown trait",
        { traits: ["humming", "yodelling"], kind: "overlaps" },
        'connections.yaml: unknown trait "yodelling"',
      ],
      [
        "an unknown source",
        {
          traits: ["humming", "whistling"],
          kind: "overlaps",
          sources: ["nobody-1999"],
        },
        'connections.yaml: unknown source "nobody-1999"',
      ],
      [
        "the same trait twice",
        { traits: ["humming", "humming"], kind: "overlaps" },
        "can't connect to itself",
      ],
      [
        "a direction without a source",
        { traits: ["humming", "whistling"], kind: "feeds-into" },
        "must have a source",
      ],
    ])("rejects one with %s", (_, connection, message) => {
      writeConnections(connection);
      expect(() => loadTraitMap(dir)).toThrow(message);
    });

    it("rejects a pair listed in both directions", () => {
      writeConnections(
        { traits: ["humming", "whistling"], kind: "overlaps" },
        { traits: ["whistling", "humming"], kind: "contrasts" },
      );
      expect(() => loadTraitMap(dir)).toThrow(
        '"humming and whistling" is listed twice',
      );
    });
  });

  it("lists every problem at once", () => {
    writeTrait({ ...DRAFT, domain: "musical" });
    writeTrait({ ...DRAFT, id: "whistling", name: "" }, "whistling.md");
    expect(() => loadTraitMap(dir)).toThrow(
      /humming\.md: unknown domain[\s\S]*whistling\.md: name/,
    );
  });
});
