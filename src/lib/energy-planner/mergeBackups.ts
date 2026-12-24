import type { EnergyPlannerExportData } from "@/components/energy-planner/ImportExport/ImportExport.utils";

/**
 * Three-way merge of two devices' backups, against the backup both last
 * agreed on (the base). Whatever changed on only one side is kept; when the
 * same thing changed on both, this device wins. Records are matched by id
 * (or date, or name), so an activity added on the phone and another added
 * on the laptop both survive, and a record deleted on one side stays
 * deleted unless the other side edited it.
 *
 * With no base (the first sync between two devices) everything from both
 * sides is kept.
 */

type Data = EnergyPlannerExportData["data"];
type Json = unknown;

/** Game saves are whole states: mixing fields from two would break them. */
const WHOLE = new Set([
  "bonsaiGameState",
  "gladeGameState",
  "meadowmereGameState",
  "pointsPrestige",
  "driftSettings",
]);

const KEYS = ["id", "date", "name"] as const;

const same = (a: Json, b: Json) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

const isObject = (v: Json): v is Record<string, Json> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The field a list's records are matched by, if they all have one. */
function keyOf(lists: Json[]): (typeof KEYS)[number] | null {
  const items = lists.flatMap((list) => (Array.isArray(list) ? list : []));
  if (items.length === 0 || !items.every(isObject)) return null;
  return (
    KEYS.find((key) => items.every((item) => typeof item[key] === "string")) ??
    null
  );
}

/** Takes one side whole. */
function pick(base: Json, local: Json, remote: Json, hasBase: boolean): Json {
  if (same(local, remote)) return local;
  if (hasBase && same(local, base)) return remote;
  if (hasBase && same(remote, base)) return local;
  return local ?? remote;
}

function mergeList(
  key: string,
  base: Json,
  local: Json,
  remote: Json,
  hasBase: boolean,
): Json[] {
  const index = (list: Json) =>
    new Map(
      (Array.isArray(list) ? (list as Record<string, Json>[]) : []).map(
        (item) => [item[key] as string, item],
      ),
    );
  const b = index(base);
  const l = index(local);
  const r = index(remote);
  return [...new Set([...l.keys(), ...r.keys()])].flatMap((id) => {
    const merged = mergeValue(b.get(id), l.get(id), r.get(id), hasBase);
    return merged === undefined ? [] : [merged];
  });
}

function mergeValue(
  base: Json,
  local: Json,
  remote: Json,
  hasBase: boolean,
): Json {
  if (same(local, remote)) return local;
  if (isObject(local) && isObject(remote)) {
    const b = isObject(base) ? base : {};
    const out: Record<string, Json> = {};
    for (const field of new Set([
      ...Object.keys(local),
      ...Object.keys(remote),
    ])) {
      const merged = mergeValue(b[field], local[field], remote[field], hasBase);
      if (merged !== undefined) out[field] = merged;
    }
    return out;
  }
  if (Array.isArray(local) && Array.isArray(remote)) {
    const key = keyOf([local, remote]);
    if (key) return mergeList(key, base, local, remote, hasBase);
  }
  return pick(base, local, remote, hasBase);
}

/** Points earned on each device since the last sync all count. */
function mergePoints(
  base: number | null | undefined,
  local: number | null | undefined,
  remote: number | null | undefined,
  hasBase: boolean,
): number | null {
  if (local == null && remote == null) return null;
  if (!hasBase) return Math.max(local ?? 0, remote ?? 0);
  const b = base ?? 0;
  return Math.max(0, (local ?? b) + (remote ?? b) - b);
}

/** The later of two YYYY-MM-DD days. */
function laterDate(
  local: string | null | undefined,
  remote: string | null | undefined,
): string | null {
  if (!(local && remote)) return local ?? remote ?? null;
  return local > remote ? local : remote;
}

/** One-off and repeating activities as one list, so a converted one isn't doubled. */
const activities = (data: Data | undefined) =>
  data
    ? [...(data.oneOffActivities ?? []), ...(data.repeatingActivities ?? [])]
    : undefined;

/** JSON round trip, so Dates compare equal to the strings Drive gives back. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));

export function mergeBackups(
  base: EnergyPlannerExportData | undefined,
  local: EnergyPlannerExportData,
  remote: EnergyPlannerExportData,
): EnergyPlannerExportData {
  const hasBase = base !== undefined;
  const b = (base ? plain(base.data) : {}) as Record<string, Json>;
  const l = plain(local.data) as Record<string, Json>;
  const r = plain(remote.data) as Record<string, Json>;
  const out: Record<string, Json> = {};

  for (const field of new Set([...Object.keys(l), ...Object.keys(r)])) {
    if (
      field === "oneOffActivities" ||
      field === "repeatingActivities" ||
      field === "points" ||
      field === "lastActiveDate"
    ) {
      continue;
    }
    const merged = WHOLE.has(field)
      ? pick(b[field], l[field], r[field], hasBase)
      : mergeValue(b[field], l[field], r[field], hasBase);
    out[field] = merged ?? null;
  }

  const merged = mergeList(
    "id",
    activities(b as Data),
    activities(l as Data),
    activities(r as Data),
    hasBase,
  ) as NonNullable<Data["oneOffActivities"]>;
  out.oneOffActivities = merged.filter((a) => !a.repeatConfig);
  out.repeatingActivities = merged.filter((a) => !!a.repeatConfig);
  out.points = mergePoints(
    b.points as number | null,
    l.points as number | null,
    r.points as number | null,
    hasBase,
  );
  out.lastActiveDate = laterDate(
    l.lastActiveDate as string | null,
    r.lastActiveDate as string | null,
  );

  return {
    version: local.version,
    exportDate: new Date().toISOString(),
    data: out as Data,
  };
}
