import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { type ZodType, z } from "zod";
import {
  type Connection,
  ConnectionSchema,
  type Group,
  GroupSchema,
  type Source,
  SourceSchema,
  type Trait,
  TraitSchema,
} from "./schema";

const DATA_DIR = path.join(process.cwd(), "data/trait-map");

export interface TraitMap {
  domains: Group[];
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
  const domains = readList("domains.yaml", GroupSchema, byId);
  const neurotypes = readList("neurotypes.yaml", GroupSchema, byId);
  const sources = readList("sources.yaml", SourceSchema, byId);

  const traits = readdirSync(path.join(/*turbopackIgnore: true*/ dir, "traits"))
    .filter((name) => name.endsWith(".md"))
    .sort()
    .flatMap((name) => {
      const file = `traits/${name}`;
      const trait = check(file, TraitSchema, () =>
        parseTraitFile(
          readFileSync(path.join(/*turbopackIgnore: true*/ dir, file), "utf8"),
        ),
      );
      if (!trait) return [];
      if (name !== `${trait.id}.md`) {
        problems.push(`${file}: the file should be named ${trait.id}.md`);
      }
      for (const problem of referenceProblems(trait)) {
        problems.push(`${file}: ${problem}`);
      }
      return [trait];
    });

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
