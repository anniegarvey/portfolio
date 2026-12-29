import { describe, expect, it } from "vitest";
import {
  groupTraits,
  matchedTerm,
  matchesFilters,
  NO_FILTERS,
  relatedTraits,
} from "./explore";
import type { TraitMap } from "./load";
import type { Trait } from "./schema";

const trait = (over: Partial<Trait> & { id: string }): Trait => ({
  name: over.id,
  subtitle: "Something people do",
  kind: "trait",
  names: [],
  domain: "sensory",
  neurotypes: [],
  examples: [],
  can_help: [],
  can_be_hard: [],
  strategies: [],
  status: "draft",
  description: "A trait.",
  ...over,
});

const MAP: TraitMap = {
  domains: [
    { id: "sensory", name: "Sensory", seat: 0 },
    { id: "thinking", name: "Thinking", seat: 1 },
    { id: "attention", name: "Attention", seat: 2 },
  ],
  neurotypes: [
    { id: "adhd", name: "ADHD" },
    { id: "autism", name: "Autism" },
  ],
  sources: [],
  traits: [
    trait({
      id: "stimming",
      name: "Stimming",
      subtitle: "Moving to feel calmer",
      names: [
        { term: "self-stimulatory behaviour", sources: [] },
        { term: "fidgeting", sources: [] },
      ],
      neurotypes: [
        { id: "autism", evidence: "diagnostic", criteria: ["B1"], sources: [] },
        { id: "adhd", evidence: "reported", criteria: [], sources: [] },
      ],
    }),
    trait({ id: "misophonia", name: "Misophonia" }),
    trait({ id: "zoning", name: "Zoning", kind: "overview" }),
    trait({ id: "patterns", name: "Patterns", domain: "thinking" }),
    trait({
      id: "masking",
      name: "Masking",
      kind: "related-experience",
      domain: undefined,
    }),
  ],
  connections: [
    { traits: ["stimming", "misophonia"], kind: "overlaps", sources: [] },
    { traits: ["zoning", "stimming"], kind: "contrasts", sources: [] },
    { traits: ["stimming", "masking"], kind: "feeds-into", sources: ["x"] },
  ],
};

const groups = groupTraits(MAP);
const stimming = groups[0].traits[2];
const matching = (filters: object) =>
  groups
    .flatMap(({ traits }) => traits)
    .filter((t) => matchesFilters(t, { ...NO_FILTERS, ...filters }))
    .map(({ id }) => id);

describe("groupTraits", () => {
  it("lists domains in order, overviews first, then related experiences", () => {
    expect(
      groups.map(({ name, traits }) => [name, traits.map(({ id }) => id)]),
    ).toEqual([
      ["Sensory", ["zoning", "misophonia", "stimming"]],
      ["Thinking", ["patterns"]],
      ["Related experiences", ["masking"]],
    ]);
  });

  it("names neurotypes in the same order for every trait", () => {
    expect(stimming.neurotypes).toEqual([
      { id: "adhd", name: "ADHD", evidence: "reported" },
      { id: "autism", name: "Autism", evidence: "diagnostic" },
    ]);
  });
});

describe("matchesFilters", () => {
  it("shows everything until something is chosen", () => {
    expect(matching({})).toHaveLength(5);
  });

  it.each([
    "STIM",
    "calmer moving",
    "fidget",
    "self stimulatory",
    " Self-Stimulatory ",
  ])("finds a trait by its name, subtitle or other names: %s", (query) => {
    expect(matching({ query })).toEqual(["stimming"]);
  });

  it("needs every word to be in the same name", () => {
    expect(matching({ query: "fidgeting behaviour" })).toEqual([]);
  });

  it("filters by neurotype and evidence", () => {
    expect(matching({ neurotype: "adhd" })).toEqual(["stimming"]);
    expect(matching({ evidence: "diagnostic" })).toEqual(["stimming"]);
    expect(matching({ evidence: "research" })).toEqual([]);
  });

  it("needs one link to fit both the neurotype and the evidence", () => {
    expect(matching({ neurotype: "adhd", evidence: "diagnostic" })).toEqual([]);
    expect(matching({ neurotype: "autism", evidence: "diagnostic" })).toEqual([
      "stimming",
    ]);
  });
});

describe("matchedTerm", () => {
  it("says which other name a search found", () => {
    expect(matchedTerm(stimming, "fidget")).toBe("fidgeting");
  });

  it("says nothing when the trait's own name matched, or without a search", () => {
    expect(matchedTerm(stimming, "stimm")).toBeUndefined();
    expect(matchedTerm(stimming, "")).toBeUndefined();
  });
});

describe("relatedTraits", () => {
  const relations = (id: string) =>
    relatedTraits(MAP, id).map((related) => [related.relation, related.id]);

  it("shows a connection from both ends", () => {
    expect(relations("stimming")).toEqual([
      ["Feeds into", "masking"],
      ["Overlaps with", "misophonia"],
      ["Contrasts with", "zoning"],
    ]);
    expect(relations("misophonia")).toEqual([["Overlaps with", "stimming"]]);
    expect(relations("masking")).toEqual([["Fed by", "stimming"]]);
  });
});
