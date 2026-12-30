import { redis } from "@/lib/redis";
import type { describeVisit } from "./visit";

// One Redis hash of counts, so `HGETALL planner:visits` in the Upstash console
// shows every day. Fields read like "2026-12-30 returning phone app" (UTC).
const VISIT_TOTALS_KEY = "planner:visits";

type Visit = Pick<
  ReturnType<typeof describeVisit>,
  "bot" | "returning" | "installed" | "device"
>;

/** Adds one visit to its day's total. */
export async function countVisit(visit: Visit): Promise<void> {
  // Local servers have no database, and PR previews share the live one.
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    process.env.IS_PULL_REQUEST === "true"
  ) {
    return;
  }
  const day = new Date().toISOString().slice(0, 10);
  // The endpoint is open to anyone, so fields use only fixed categories: that
  // caps how many a stranger can make the database hold.
  const kind = visit.bot
    ? "bot"
    : [
        visit.returning ? "returning" : "new",
        visit.device,
        visit.installed ? "app" : "browser",
      ].join(" ");
  await redis(["HINCRBY", VISIT_TOTALS_KEY, `${day} ${kind}`, 1]);
}
