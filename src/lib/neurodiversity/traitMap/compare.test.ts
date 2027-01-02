import { describe, expect, it } from "vitest";
import { compareNeurotypes } from "./compare";
import { loadTraitMap, type TraitMap } from "./load";
import type { Trait } from "./schema";

const link = (id: string, note?: string): Trait["neurotypes"][number] => ({
  id,
  evidence: "research",
  criteria: [],
  sources: [],
  note,
});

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
  ],
  neurotypes: [
    { id: "adhd", name: "ADHD" },
    { id: "autism", name: "Autism" },
    { id: "dyslexia", name: "Dyslexia" },
  ],
  sources: [],
  traits: [
    trait({ id: "a", neurotypes: [link("adhd"), link("dyslexia", "Hidden")] }),
    trait({ id: "b", neurotypes: [link("autism", "Often"), link("adhd")] }),
    trait({ id: "c", neurotypes: [link("autism")] }),
    trait({ id: "d", neurotypes: [link("dyslexia")] }),
    trait({ id: "e", domain: "thinking" }),
  ],
  connections: [{ traits: ["a", "b"], kind: "overlaps", sources: [] }],
};

describe("compareNeurotypes", () => {
  const groups = compareNeurotypes(MAP, ["adhd", "autism"]);

  it("places traits by the neurotypes they're linked with, leaving out the rest", () => {
    expect(
      groups.map(({ name, traits }) => [
        name,
        traits.map(({ id, side }) => `${id} ${side}`),
      ]),
    ).toEqual([["Sensory", ["a first", "b both", "c second"]]]);
  });

  it("only describes links with the two being compared", () => {
    const [a, b] = groups[0].traits;
    expect(a.neurotypes.map(({ id }) => id)).toEqual(["adhd"]);
    expect(a.notes).toEqual([]);
    expect(b.notes).toEqual([{ neurotype: "Autism", note: "Often" }]);
    expect(a.related.map(({ id }) => id)).toEqual(["b"]);
  });

  it("covers every trait linked to either one in the real data", () => {
    const map = loadTraitMap();
    const shown = compareNeurotypes(map, ["adhd", "autism"]).flatMap(
      ({ traits }) => traits,
    );
    expect(shown).toHaveLength(
      map.traits.filter(({ neurotypes }) =>
        neurotypes.some(({ id }) => id === "adhd" || id === "autism"),
      ).length,
    );
  });
});
