import { citedSources, type TraitMap } from "./load";
import type { Source } from "./schema";

const TYPES: { type: Source["type"]; name: string }[] = [
  { type: "diagnostic-criteria", name: "Diagnostic criteria" },
  { type: "clinical-guidance", name: "Guidance from clinicians and charities" },
  { type: "peer-reviewed", name: "Research" },
  { type: "lived-experience", name: "Lived experience" },
];

export interface SourceGroup {
  type: Source["type"];
  name: string;
  sources: (Source & { traits: { id: string; name: string }[] })[];
}

/**
 * Every source that a trait cites, with those traits. Sources that nothing
 * cites are only leads, so they're left out.
 */
export function groupSources({ traits, sources }: TraitMap): SourceGroup[] {
  const cited = traits.map((trait) => ({
    id: trait.id,
    name: trait.name,
    sources: citedSources(trait),
  }));
  const listed = sources
    .map((source) => ({
      ...source,
      traits: cited
        .filter((trait) => trait.sources.includes(source.id))
        .map(({ id, name }) => ({ id, name })),
    }))
    .filter((source) => source.traits.length > 0)
    .sort((a, b) => a.citation.localeCompare(b.citation));
  return TYPES.map(({ type, name }) => ({
    type,
    name,
    sources: listed.filter((source) => source.type === type),
  })).filter((group) => group.sources.length > 0);
}
