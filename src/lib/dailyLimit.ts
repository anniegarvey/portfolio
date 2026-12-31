let day = "";
const used = new Map<string, number>();

/**
 * Counts one use of `name` today (UTC) and says whether it's within `limit`.
 * Kept in this server's memory, so checking costs nothing; a restart starts
 * the count again.
 */
export function withinDailyLimit(name: string, limit: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used.clear();
  }
  const count = (used.get(name) ?? 0) + 1;
  used.set(name, count);
  // Logged once a day, so it's clear why changes stopped.
  if (count === limit + 1) console.warn(`Daily limit reached: ${name}`);
  return count <= limit;
}
