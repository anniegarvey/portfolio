import {
  groupTraits,
  type RelatedTrait,
  relatedTraits,
  type TraitSummary,
} from "./explore";
import type { TraitMap } from "./load";

/** Which of two neurotypes a trait is linked with so far. */
export type Side = "first" | "both" | "second";

export const SIDES: Side[] = ["first", "both", "second"];

export interface ComparedTrait extends TraitSummary {
  side: Side;
  description: string;
  /** What's particular to each neurotype, where there's something to say. */
  notes: { neurotype: string; note: string }[];
  related: RelatedTrait[];
}

export interface ComparedGroup {
  id: string;
  name: string;
  traits: ComparedTrait[];
}

/**
 * Traits by domain, each placed by which of the two neurotypes it's linked
 * with. Traits linked with neither are left out.
 */
export function compareNeurotypes(
  map: TraitMap,
  [first, second]: [string, string],
): ComparedGroup[] {
  return groupTraits(map)
    .map((group) => ({
      ...group,
      traits: group.traits.flatMap((summary) => {
        const linked = new Set(summary.neurotypes.map(({ id }) => id));
        if (!(linked.has(first) || linked.has(second))) return [];
        const trait = map.traits.find(({ id }) => id === summary.id);
        const neurotypes = summary.neurotypes.filter(({ id }) =>
          [first, second].includes(id),
        );
        return {
          ...summary,
          neurotypes,
          side: sideOf(linked.has(first), linked.has(second)),
          description: trait?.description ?? "",
          notes: neurotypes.flatMap(({ id, name }) => {
            const link = trait?.neurotypes.find((item) => item.id === id);
            return link?.note ? { neurotype: name, note: link.note } : [];
          }),
          related: relatedTraits(map, summary.id),
        };
      }),
    }))
    .filter(({ traits }) => traits.length > 0);
}

function sideOf(first: boolean, second: boolean): Side {
  if (first && second) return "both";
  return first ? "first" : "second";
}
