import { createHash } from "node:crypto";
import type { ScheduleRequest } from "./schema";

// Every stored device, scored by when its next reminder is due, so a send run
// reads only the schedules with something to send.
const DUE_KEY = "push:due";
// Before the due index, devices were listed in a plain set. Each run moves any
// still listed there into the index; this can go once that set is gone.
const LEGACY_SET_KEY = "push:schedules";

// Abandoned devices drop out on their own. The planner rewrites its schedule
// every time it's opened, so only one left unopened this long expires.
export const SCHEDULE_TTL_SECONDS = 35 * 24 * 60 * 60;

// The schedule endpoint is open to anyone, so cap how many devices it holds
// to bound what a stranger can make the server store and send to.
export const MAX_SCHEDULES = 500;

// Replaces a schedule only if nobody has changed it since it was read, so the
// sender can't overwrite a newer list the planner saved meanwhile.
const COMPARE_AND_SET = `if redis.call('GET', KEYS[1]) == ARGV[1] then
  redis.call('ZADD', KEYS[2], ARGV[4], KEYS[1])
  return redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
end
return false`;

// Upstash Redis over its REST API: plain fetch, no client library or open
// connection, which suits a server that sleeps between requests.
async function redis<T>(command: (string | number)[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!(url && token)) throw new Error("Upstash Redis is not configured");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis ${command[0]} failed`);
  const { result } = (await response.json()) as { result: T };
  return result;
}

/** When a schedule next needs a send run: its earliest reminder, or never. */
const nextDue = (schedule: ScheduleRequest): number | string =>
  schedule.reminders.length === 0
    ? "+inf"
    : Math.min(...schedule.reminders.map((r) => r.at));

const keyFor = (endpoint: string) =>
  `push:schedule:${createHash("sha256").update(endpoint).digest("hex")}`;

/** A stored schedule along with the exact text it was read as. */
export interface StoredSchedule {
  key: string;
  raw: string;
  schedule: ScheduleRequest;
}

/** Saves a device's schedule. False when the store is full of other devices. */
export async function saveSchedule(
  schedule: ScheduleRequest,
): Promise<boolean> {
  const key = keyFor(schedule.subscription.endpoint);
  const known = await redis<string | null>(["ZSCORE", DUE_KEY, key]);
  if (
    known === null &&
    (await redis<number>(["ZCARD", DUE_KEY])) >= MAX_SCHEDULES
  ) {
    return false;
  }
  await redis([
    "SET",
    key,
    JSON.stringify(schedule),
    "EX",
    SCHEDULE_TTL_SECONDS,
  ]);
  await redis(["ZADD", DUE_KEY, nextDue(schedule), key]);
  return true;
}

export async function deleteSchedule(endpoint: string): Promise<void> {
  const key = keyFor(endpoint);
  await redis(["DEL", key]);
  await redis(["ZREM", DUE_KEY, key]);
}

async function moveLegacySchedules(): Promise<void> {
  const keys = await redis<string[]>(["SMEMBERS", LEGACY_SET_KEY]);
  if (keys.length === 0) return;
  // Scored as due now; the send run that reads them sets their real score.
  await redis(["ZADD", DUE_KEY, ...keys.flatMap((key) => [0, key])]);
  await redis(["DEL", LEGACY_SET_KEY]);
}

/** The schedules with a reminder due at or before `now`. */
export async function loadDueSchedules(now: number): Promise<StoredSchedule[]> {
  await moveLegacySchedules();
  const keys = await redis<string[]>(["ZRANGEBYSCORE", DUE_KEY, "-inf", now]);
  if (keys.length === 0) return [];
  const values = await redis<(string | null)[]>(["MGET", ...keys]);
  // Expired schedules leave their key behind in the index; tidy those up.
  const expired = keys.filter((_, i) => values[i] === null);
  if (expired.length > 0) await redis(["ZREM", DUE_KEY, ...expired]);
  return keys.flatMap((key, i) => {
    const raw = values[i];
    return raw === null
      ? []
      : [{ key, raw, schedule: JSON.parse(raw) as ScheduleRequest }];
  });
}

/**
 * Swaps in `next` if the schedule is still exactly as read. False means the
 * planner saved a newer one in between, which wins.
 */
export async function replaceSchedule(
  stored: StoredSchedule,
  next: ScheduleRequest,
): Promise<boolean> {
  const result = await redis<string | null>([
    "EVAL",
    COMPARE_AND_SET,
    2,
    stored.key,
    DUE_KEY,
    stored.raw,
    JSON.stringify(next),
    SCHEDULE_TTL_SECONDS,
    nextDue(next),
  ]);
  return result === "OK";
}
