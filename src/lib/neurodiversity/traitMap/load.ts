import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { type ZodType, z } from "zod";
import type { TraitDetails } from "./explore";
import {
  type Connection,
  ConnectionSchema,
  type Domain,
  DomainSchema,
  type Group,
  GroupSchema,
  type SharedStrategy,
  SharedStrategySchema,
  type Source,
  SourceSchema,
  type Trait,
  type TraitFile,
  TraitSchema,
} from "./schema";

const DATA_DIR = path.join(process.cwd(), "data/trait-map");

export interface TraitMap {
  domains: Domain[];
  neurotypes: Group[];
  sources: Source[];
  traits: Trait[];
  connections: Connection[];
}

/**
 * Reads the trait map's data files. Runs on the server at build time. Throws
 * one error that lists every problem, so a broken file fails the build. The
 * turbopackIgnore comments stop the bundler packing the whole repo with it.
 */
export function loadTraitMap(dir = DATA_DIR): TraitMap {
  const problems: string[] = [];

  function check<T>(file: string, schema: ZodType<T>, read: () => unknown) {
    try {
      const result = schema.safeParse(read());
      if (result.success) return result.data;
      for (const { path: at, message } of result.error.issues) {
        problems.push(`${file}: ${at.join(".")}: ${message}`);
      }
    } catch (error) {
      problems.push(`${file}: ${(error as Error).message}`);
    }
    return null;
  }

  /** Reads a YAML list whose items must each have a different key. */
  function readList<T>(
    file: string,
    item: ZodType<T>,
    keyOf: (item: T) => string,
  ) {
    const read = () =>
      parse(
        readFileSync(path.join(/*turbopackIgnore: true*/ dir, file), "utf8"),
      );
    const list = check(file, z.array(item), read) ?? [];
    const keys = list.map(keyOf);
    for (const key of new Set(keys.filter((k, i) => keys.indexOf(k) !== i))) {
      problems.push(`${file}: "${key}" is listed twice`);
    }
    return list;
  }

  const byId = ({ id }: { id: string }) => id;
  const domains = readList("domains.yaml", DomainSchema, byId);
  const neurotypes = readList("neurotypes.yaml", GroupSchema, byId);
  const sources = readList("sources.yaml", SourceSchema, byId);

  const strategies = readList("strategies.yaml", SharedStrategySchema, byId);
  for (const problem of unknownIds(
    "source",
    strategies.flatMap((strategy) => strategy.sources),
    sources,
  )) {
    problems.push(`strategies.yaml: ${problem}`);
  }

  const traits = readdirSync(path.join(/*turbopackIgnore: true*/ dir, "traits"))
    .filter((name) => name.endsWith(".md"))
    .sort()
    .flatMap((name) => {
      const file = `traits/${name}`;
      const written = check(file, TraitSchema, () =>
        parseTraitFile(
          readFileSync(path.join(/*turbopackIgnore: true*/ dir, file), "utf8"),
        ),
      );
      if (!written) return [];
      const shared = written.strategies.flatMap((item) => item.shared ?? []);
      for (const problem of unknownIds("strategy", shared, strategies)) {
        problems.push(`${file}: ${problem}`);
      }
      const trait = fillStrategies(written, strategies);
      if (name !== `${trait.id}.md`) {
        problems.push(`${file}: the file should be named ${trait.id}.md`);
      }
      for (const problem of referenceProblems(trait)) {
        problems.push(`${file}: ${problem}`);
      }
      return [trait];
    });

  // Two of either would cover each other on the constellation
  for (const { seat } of repeats(domains, ({ seat }) => `${seat}`)) {
    problems.push(`domains.yaml: more than one domain has seat ${seat}`);
  }
  for (const { id, star } of repeats(
    traits.filter((trait) => trait.star),
    (trait) => `${trait.domain} ${trait.star}`,
  )) {
    problems.push(
      `traits/${id}.md: another trait in its domain is star ${star}`,
    );
  }

  const connections = readList(
    "connections.yaml",
    ConnectionSchema,
    (connection) => connection.traits.toSorted().join(" and "),
  );
  for (const connection of connections) {
    for (const problem of [
      ...unknownIds("trait", connection.traits, traits),
      ...unknownIds("source", connection.sources, sources),
    ]) {
      problems.push(`connections.yaml: ${problem}`);
    }
  }

  function referenceProblems(trait: Trait): string[] {
    const cited = citedSources(trait);
    const unchecked = sources.filter(
      ({ id, date_checked }) => cited.includes(id) && !date_checked,
    );
    return [
      ...unknownIds("domain", trait.domain ? [trait.domain] : [], domains),
      ...unknownIds("neurotype", mentionedNeurotypes(trait), neurotypes),
      ...unknownIds("source", cited, sources),
      ...(trait.status === "reviewed" ? unchecked : []).map(
        ({ id }) => `reviewed, but source "${id}" hasn't been checked`,
      ),
    ];
  }

  if (problems.length > 0) {
    throw new Error(`Trait map data has problems:\n${problems.join("\n")}`);
  }
  return { domains, neurotypes, sources, traits, connections };
}

/** The items whose key an earlier item already has. */
function repeats<T>(items: T[], keyOf: (item: T) => string): T[] {
  const keys = items.map(keyOf);
  return items.filter((_, i) => keys.indexOf(keys[i]) !== i);
}

/** Swaps each shared strategy's id for its text, caveat and sources. */
function fillStrategies(trait: TraitFile, known: SharedStrategy[]): Trait {
  const strategies = trait.strategies.map(
    ({ shared, text = "", when, sources }) => {
      const found = known.find(({ id }) => id === shared);
      return {
        text: found?.text ?? text,
        when,
        caveat: found?.caveat,
        sources: [...new Set([...sources, ...(found?.sources ?? [])])],
      };
    },
  );
  return { ...trait, strategies };
}

/** YAML between two `---` lines, then the description in plain paragraphs. */
function parseTraitFile(text: string): unknown {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error("must start with details between two --- lines");
  return { ...parse(match[1]), description: match[2] };
}

function unknownIds(what: string, ids: string[], known: { id: string }[]) {
  return [...new Set(ids)]
    .filter((id) => !known.some((item) => item.id === id))
    .map((id) => `unknown ${what} "${id}"`);
}

function mentionedNeurotypes(trait: Trait): string[] {
  return [
    ...trait.neurotypes.map(({ id }) => id),
    ...trait.examples.flatMap((example) => example.neurotypes),
  ];
}

/** Every source id a trait cites, in the order its page mentions them. */
export function citedSources(trait: Trait): string[] {
  return [
    ...trait.names.flatMap(({ sources }) => sources),
    ...trait.neurotypes.flatMap(({ sources }) => sources),
    ...(trait.scale?.sources ?? []),
    ...trait.can_help.flatMap(({ sources }) => sources),
    ...trait.can_be_hard.flatMap(({ sources }) => sources),
    ...trait.strategies.flatMap(({ sources }) => sources),
    ...trait.examples.flatMap(({ source }) => source ?? []),
  ];
}

/** A trait with the sources it cites and the names of its neurotypes. */
export function traitDetails(map: TraitMap, trait: Trait): TraitDetails {
  const names = map.neurotypes.map(({ id, name }) => [id, name]);
  return {
    trait,
    cited: [...new Set(citedSources(trait))].flatMap((id) =>
      map.sources.filter((source) => source.id === id),
    ),
    neurotypeNames: Object.fromEntries(names),
  };
}
