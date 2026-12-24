import type { ZodType } from "zod";
import { getTodayDateString } from "@/lib/date";

/**
 * Copies a save the game can't read to its own dated key. The game starts
 * afresh and overwrites the original, so this copy is what makes it
 * recoverable. The first copy of a day is kept: any later one is a newer game.
 */
function keepUnreadableSave(key: string, raw: string): void {
  const copyKey = `${key}-unreadable-${getTodayDateString()}`;
  try {
    if (localStorage.getItem(copyKey) === null) {
      localStorage.setItem(copyKey, raw);
    }
  } catch {
    // Storage is full. The game should still start.
  }
}

/**
 * Reads a game's save. Null when there is none, or it can't be understood, in
 * which case a copy is kept.
 */
export function readSave<State>(
  key: string,
  schema: ZodType<State>,
): State | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    if (result.success) return result.data;
  } catch {
    // Not JSON, so unreadable like a failed schema check.
  }
  keepUnreadableSave(key, raw);
  return null;
}

export function writeSave<State>(key: string, state: State): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(state));
}
