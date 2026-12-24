import type { ZodType } from "zod";

/** Reads a game's save. Null when there is none, or it can't be understood. */
export function readSave<State>(
  key: string,
  schema: ZodType<State>,
): State | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function writeSave<State>(key: string, state: State): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(state));
}
