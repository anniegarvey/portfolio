import { describe, expect, it } from "vitest";
import { loadTraitMap, type TraitMap } from "./load";
import type { Source, Trait } from "./schema";
import { groupSources } from "./sources";

const source = (id: string, type: Source["type"]): Source => ({
  id,
  citation: `Citation ${id}`,
  url: `https://example.com/${id}`,
  type,
});

const trait = (id: string, sources: string[]): Trait => ({
  id,
  name: id.toUpperCase(),
  subtitle: "Something people do",
  kind: "trait",
  names: [],
  domain: "sensory",
  neurotypes: [{ id: "adhd", evidence: "research", criteria: [], sources }],
  examples: [],
  can_help: [],
  can_be_hard: [],
  strategies: [],
  status: "draft",
  description: "A trait.",
});

const MAP: TraitMap = {
  domains: [],
  neurotypes: [],
  connections: [],
  sources: [
    source("z", "peer-reviewed"),
    source("m", "lived-experience"),
    source("b", "peer-reviewed"),
    source("unused", "clinical-guidance"),
  ],
  traits: [trait("one", ["z", "m"]), trait("two", ["b", "z"])],
};

describe("groupSources", () => {
  it("groups the cited sources by type, in order of citation, with their traits", () => {
    const groups = groupSources(MAP).map(({ name, sources }) => [
      name,
      sources.map(({ id, traits }) => [id, traits]),
    ]);
    const one = { id: "one", name: "ONE" };
    const two = { id: "two", name: "TWO" };
    expect(groups).toEqual([
      [
        "Research",
        [
          ["b", [two]],
          ["z", [one, two]],
        ],
      ],
      ["Lived experience", [["m", [one]]]],
    ]);
  });

  it("gives every listed source in the real data a link", () => {
    const listed = groupSources(loadTraitMap()).flatMap((g) => g.sources);
    expect(listed.length).toBeGreaterThan(100);
    expect(listed.filter(({ url }) => !url)).toEqual([]);
  });
});
