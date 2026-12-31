import type { TraitMap } from "./load";
import type { Connection, Source, Trait } from "./schema";

export type Evidence = Trait["neurotypes"][number]["evidence"];

export const EVIDENCE_LEVELS: Record<
  Evidence,
  { label: string; hint: string }
> = {
  diagnostic: {
    label: "Diagnostic",
    hint: "Part of the official diagnostic criteria",
  },
  research: {
    label: "Research",
    hint: "Described in research or clinical guidance, but not a criterion",
  },
  reported: {
    label: "Reported",
    hint: "Widely described by people themselves, with little or mixed research so far",
  },
};

/** The part of a trait that the list needs, to keep the page small. */
export interface TraitSummary {
  id: string;
  name: string;
  subtitle: string;
  kind: Trait["kind"];
  status: Trait["status"];
  domain?: string;
  terms: string[];
  neurotypes: { id: string; name: string; evidence: Evidence }[];
}

export interface TraitGroup {
  id: string;
  name: string;
  traits: TraitSummary[];
}

export interface TraitFilters {
  query: string;
  /** An empty string means any. */
  neurotype: string;
  evidence: string;
}

export const NO_FILTERS: TraitFilters = {
  query: "",
  neurotype: "",
  evidence: "",
};

function summarise(trait: Trait, { neurotypes }: TraitMap): TraitSummary {
  return {
    id: trait.id,
    name: trait.name,
    subtitle: trait.subtitle,
    kind: trait.kind,
    status: trait.status,
    domain: trait.domain,
    terms: trait.names.map(({ term }) => term),
    neurotypes: neurotypes.flatMap(({ id, name }) =>
      trait.neurotypes
        .filter((link) => link.id === id)
        .map(({ evidence }) => ({ id, name, evidence })),
    ),
  };
}

/** Traits by domain, overviews first, then the related experiences. */
export function groupTraits(map: TraitMap): TraitGroup[] {
  const summaries = map.traits
    .map((trait) => summarise(trait, map))
    .sort(
      (a, b) =>
        Number(b.kind === "overview") - Number(a.kind === "overview") ||
        a.name.localeCompare(b.name),
    );
  return [
    ...map.domains.map(({ id, name }) => ({
      id,
      name,
      traits: summaries.filter(({ domain }) => domain === id),
    })),
    {
      id: "related-experiences",
      name: "Related experiences",
      traits: summaries.filter(({ domain }) => !domain),
    },
  ].filter(({ traits }) => traits.length > 0);
}

/** Lowercase words only, so "Self-stimulatory" and "self stimulatory" match. */
function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matches(text: string, query: string): boolean {
  const target = normalise(text);
  return normalise(query)
    .split(" ")
    .every((word) => target.includes(word));
}

/** The other name that a search found a trait by, if its own didn't match. */
export function matchedTerm(
  trait: TraitSummary,
  query: string,
): string | undefined {
  if (matches(`${trait.name} ${trait.subtitle}`, query)) return undefined;
  return trait.terms.find((term) => matches(term, query));
}

export function matchesFilters(
  trait: TraitSummary,
  { query, neurotype, evidence }: TraitFilters,
): boolean {
  const found = [`${trait.name} ${trait.subtitle}`, ...trait.terms].some(
    (text) => matches(text, query),
  );
  if (!found) return false;
  if (!(neurotype || evidence)) return true;
  // One link has to fit both, so "autism" with "diagnostic" leaves out a trait
  // that's only diagnostic for ADHD
  return trait.neurotypes.some(
    (link) =>
      (!neurotype || link.id === neurotype) &&
      (!evidence || link.evidence === evidence),
  );
}

export interface RelatedTrait {
  id: string;
  name: string;
  subtitle: string;
  status: Trait["status"];
  relation: string;
}

function relationLabel({ kind, traits }: Connection, id: string): string {
  if (kind === "overlaps") return "Overlaps with";
  if (kind === "contrasts") return "Contrasts with";
  return traits[0] === id ? "Feeds into" : "Fed by";
}

/** What it takes to show everything about one trait. */
export interface TraitDetails {
  trait: Trait;
  /** In the order they're numbered. */
  cited: Source[];
  neurotypeNames: Record<string, string>;
}

/** Every trait connected to this one, from either end, in name order. */
export function relatedTraits(map: TraitMap, id: string): RelatedTrait[] {
  return map.connections
    .filter(({ traits }) => traits.includes(id))
    .flatMap((connection) => {
      const [first, second] = connection.traits;
      const otherId = first === id ? second : first;
      return map.traits
        .filter((trait) => trait.id === otherId)
        .map(({ name, subtitle, status }) => ({
          id: otherId,
          name,
          subtitle,
          status,
          relation: relationLabel(connection, id),
        }));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
