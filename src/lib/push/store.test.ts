import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScheduleRequest } from "./schema";
import {
  deleteSchedule,
  loadDueSchedules,
  MAX_SCHEDULES,
  replaceSchedule,
  SCHEDULE_TTL_SECONDS,
  saveSchedule,
} from "./store";

const schedule = (n = 0): ScheduleRequest => ({
  subscription: {
    endpoint: `https://fcm.googleapis.com/fcm/send/${n}`,
    keys: { p256dh: "p", auth: "a" },
  },
  reminders: [{ at: 1, title: "Take meds", body: "", tag: "t" }],
});

const NOW = 1_000;

// A tiny in-memory Redis answering the commands the store sends.
function fakeRedis() {
  const strings = new Map<string, string>();
  const ttls = new Map<string, number>();
  const sets = new Map<string, Set<string>>();
  const zsets = new Map<string, Map<string, number>>();
  const commands: (string | number)[][] = [];
  const setOf = (key: string) => {
    const set = sets.get(key) ?? new Set<string>();
    sets.set(key, set);
    return set;
  };
  const zsetOf = (key: string) => {
    const zset = zsets.get(key) ?? new Map<string, number>();
    zsets.set(key, zset);
    return zset;
  };
  const score = (value: string) =>
    ({ "+inf": Infinity, "-inf": -Infinity })[value] ?? Number(value);
  const zadd = (key: string, pairs: string[]) => {
    for (let i = 0; i < pairs.length; i += 2) {
      zsetOf(key).set(pairs[i + 1], score(pairs[i]));
    }
    return pairs.length / 2;
  };
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const command = JSON.parse(init.body as string) as (string | number)[];
    commands.push(command);
    const [name, ...args] = command.map(String);
    const handlers: Record<string, () => unknown> = {
      SET: () => {
        strings.set(args[0], args[1]);
        if (args[2] === "EX") ttls.set(args[0], Number(args[3]));
        return "OK";
      },
      GET: () => strings.get(args[0]) ?? null,
      MGET: () => args.map((key) => strings.get(key) ?? null),
      DEL: () => Number(strings.delete(args[0]) || sets.delete(args[0])),
      SMEMBERS: () => [...setOf(args[0])],
      ZADD: () => zadd(args[0], args.slice(1)),
      ZREM: () => args.slice(1).filter((m) => zsetOf(args[0]).delete(m)).length,
      ZCARD: () => zsetOf(args[0]).size,
      ZSCORE: () => zsetOf(args[0]).get(args[1])?.toString() ?? null,
      ZRANGEBYSCORE: () =>
        [...zsetOf(args[0])]
          .filter(([, s]) => s >= score(args[1]) && s <= score(args[2]))
          .map(([member]) => member),
      // EVAL script numkeys key dueKey expected next ttl score
      EVAL: () => {
        const [, , key, dueKey, expected, next, ttl, nextScore] = args;
        if (strings.get(key) !== expected) return null;
        zadd(dueKey, [nextScore, key]);
        strings.set(key, next);
        ttls.set(key, Number(ttl));
        return "OK";
      },
    };
    return new Response(JSON.stringify({ result: handlers[name]() }));
  });
  return { fetchMock, commands, strings, ttls, setOf, zsetOf };
}

describe("push schedule store", () => {
  let redis: ReturnType<typeof fakeRedis>;

  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    redis = fakeRedis();
    vi.stubGlobal("fetch", redis.fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("saves, loads and deletes schedules", async () => {
    expect(await saveSchedule(schedule())).toBe(true);
    const [loaded] = await loadDueSchedules(NOW);
    expect(loaded.schedule).toEqual(schedule());
    expect(loaded.raw).toBe(JSON.stringify(schedule()));

    await deleteSchedule(schedule().subscription.endpoint);
    expect(await loadDueSchedules(NOW)).toEqual([]);
  });

  it("authenticates with the token and keys by a hash of the endpoint", async () => {
    await saveSchedule(schedule());
    expect(redis.fetchMock.mock.calls[0][0]).toBe("https://redis.test");
    expect(redis.fetchMock.mock.calls[0][1].headers).toEqual({
      Authorization: "Bearer token",
    });
    const set = redis.commands.find((c) => c[0] === "SET");
    expect(set?.[1]).toMatch(/^push:schedule:[0-9a-f]{64}$/);
  });

  it("expires schedules that aren't refreshed", async () => {
    await saveSchedule(schedule());
    expect([...redis.ttls.values()]).toEqual([SCHEDULE_TTL_SECONDS]);
  });

  it("refuses new devices once full, but still updates known ones", async () => {
    for (let n = 0; n < MAX_SCHEDULES; n++) {
      expect(await saveSchedule(schedule(n))).toBe(true);
    }
    expect(await saveSchedule(schedule(MAX_SCHEDULES))).toBe(false);
    expect(await saveSchedule(schedule(0))).toBe(true);
  });

  it("forgets expired schedules when loading", async () => {
    await saveSchedule(schedule());
    redis.strings.clear(); // as if the key expired
    expect(await loadDueSchedules(NOW)).toEqual([]);
    expect(redis.zsetOf("push:due").size).toBe(0);
  });

  it("replaces a schedule only if it's unchanged since it was read", async () => {
    await saveSchedule(schedule());
    const [loaded] = await loadDueSchedules(NOW);
    const next = { ...schedule(), reminders: [] };

    expect(await replaceSchedule(loaded, next)).toBe(true);
    // Nothing left to send, so it isn't due again.
    expect([...redis.zsetOf("push:due").values()]).toEqual([
      Number.POSITIVE_INFINITY,
    ]);
    // The stored text has moved on, so the old read no longer matches.
    expect(await replaceSchedule(loaded, schedule())).toBe(false);
    expect(redis.strings.get(loaded.key)).toBe(JSON.stringify(next));
  });

  it("loads only schedules with a reminder due", async () => {
    const later = (n: number) => ({
      ...schedule(n),
      reminders: [{ ...schedule().reminders[0], at: NOW + 1 }],
    });
    await saveSchedule(schedule(0));
    await saveSchedule(later(1));
    await saveSchedule({ ...schedule(2), reminders: [] });

    const loaded = await loadDueSchedules(NOW);
    expect(loaded.map((s) => s.schedule)).toEqual([schedule(0)]);
    expect(redis.commands.filter((c) => c[0] === "MGET")).toEqual([
      ["MGET", loaded[0].key],
    ]);
  });

  it("scores a schedule by its earliest reminder", async () => {
    await saveSchedule({
      ...schedule(),
      reminders: [
        { ...schedule().reminders[0], at: 30 },
        { ...schedule().reminders[0], at: 20 },
      ],
    });
    expect([...redis.zsetOf("push:due").values()]).toEqual([20]);
  });

  it("reads nothing more when no reminder is due", async () => {
    await saveSchedule({ ...schedule(), reminders: [] });
    redis.commands.length = 0;
    expect(await loadDueSchedules(NOW)).toEqual([]);
    expect(redis.commands.map((c) => c[0])).toEqual([
      "SMEMBERS",
      "ZRANGEBYSCORE",
    ]);
  });

  it("moves schedules from the old device set into the due index", async () => {
    await saveSchedule(schedule());
    const [key] = redis.zsetOf("push:due").keys();
    redis.zsetOf("push:due").clear();
    redis.setOf("push:schedules").add(key);

    const [loaded] = await loadDueSchedules(NOW);
    expect(loaded.schedule).toEqual(schedule());
    expect(redis.setOf("push:schedules").size).toBe(0);
  });

  it("fails when Redis isn't configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    await expect(loadDueSchedules(NOW)).rejects.toThrow("not configured");
  });

  it("fails when Redis returns an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 500 })),
    );
    await expect(loadDueSchedules(NOW)).rejects.toThrow("SMEMBERS failed");
  });
});
