import { v4 as uuidv4 } from "uuid";
import { getBurnoutZone } from "./burnout";
import type { WellnessConfig, WellnessEntry } from "./schema";

export function buildEntry(
  config: WellnessConfig,
  responses: Record<string, number | null>,
  note: string,
  date: string,
  tickedSignIds: string[] = [],
): WellnessEntry {
  const metrics = config.metrics.map((m) => ({
    metricId: m.id,
    label: m.label,
    value: responses[m.id] ?? null,
  }));
  const entry: WellnessEntry = { id: uuidv4(), date, metrics };
  const trimmed = note.trim();
  if (trimmed) entry.note = trimmed;
  const burnout = config.burnout;
  if (burnout?.enabled) {
    const ticked = burnout.signs.filter((s) => tickedSignIds.includes(s.id));
    entry.burnout = {
      ticked,
      outOf: burnout.signs.length,
      zone: getBurnoutZone(ticked.length, burnout),
    };
  }
  return entry;
}

/**
 * An entry counts as filled once anything is answered. With a burnout
 * check-in on, ticking no signs is an answer too ("none this time").
 */
export function isEntryFilled(
  responses: Record<string, number | null>,
  note: string,
  hasBurnoutCheckIn = false,
): boolean {
  return (
    hasBurnoutCheckIn ||
    Object.values(responses).some((v) => v !== null) ||
    note.trim().length > 0
  );
}
