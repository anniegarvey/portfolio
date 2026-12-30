import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as dailyLimit from "@/lib/dailyLimit";
import { countVisit } from "./visitTotals";

const visit = {
  bot: false,
  returning: true,
  installed: true,
  device: "phone" as const,
};

describe("countVisit", () => {
  const fetchMock = vi.fn(
    async (_url: string, _init: RequestInit) =>
      new Response(JSON.stringify({ result: 1 })),
  );

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-30T23:59:00Z") });
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubEnv("IS_PULL_REQUEST", "false");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    [visit, "2026-12-30 returning phone app"],
    [
      { ...visit, returning: false, installed: false, device: "desktop" },
      "2026-12-30 new desktop browser",
    ],
    [{ ...visit, bot: true }, "2026-12-30 bot"],
  ] as const)("adds one to the day's total for %o", async (seen, field) => {
    await countVisit(seen);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual([
      "HINCRBY",
      "planner:visits",
      field,
      1,
    ]);
  });

  it.each([
    ["UPSTASH_REDIS_REST_URL", ""],
    ["IS_PULL_REQUEST", "true"],
  ])("counts nothing when %s is '%s'", async (name, value) => {
    vi.stubEnv(name, value);
    await countVisit(visit);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("counts nothing once over the daily limit", async () => {
    vi.spyOn(dailyLimit, "withinDailyLimit").mockReturnValueOnce(false);
    await countVisit(visit);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
