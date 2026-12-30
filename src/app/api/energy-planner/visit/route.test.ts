import { afterEach, describe, expect, it, vi } from "vitest";
import { countVisit } from "@/lib/energy-planner/visitTotals";
import { POST } from "./route";

vi.mock("@/lib/energy-planner/visitTotals", () => ({ countVisit: vi.fn() }));

const request = (body: string, userAgent?: string) =>
  new Request("http://localhost/api/energy-planner/visit", {
    method: "POST",
    headers: userAgent ? { "user-agent": userAgent } : {},
    body,
  });

describe("visit API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(countVisit).mockReset();
  });

  it("logs one anonymous line per visit", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const response = await POST(
      request(
        JSON.stringify({ returning: true, installed: false, language: "en" }),
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.0; rv:121.0) Gecko/20100101 Firefox/121.0",
      ),
    );
    expect(response.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(log.mock.calls[0][0])).toEqual({
      event: "planner-visit",
      bot: false,
      returning: true,
      installed: false,
      device: "desktop",
      browser: "firefox",
      language: "en",
      referrer: "none",
    });
  });

  it("adds the visit to the daily totals", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    await POST(request(JSON.stringify({ returning: true, installed: true })));
    expect(countVisit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ returning: true, installed: true }),
    );
  });

  it("still accepts the visit when the totals can't be saved", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(countVisit).mockRejectedValue(new Error("Redis HINCRBY failed"));
    const response = await POST(
      request(JSON.stringify({ returning: true, installed: true })),
    );
    expect(response.status).toBe(204);
    expect(error).toHaveBeenCalledOnce();
  });

  it("treats a missing user agent as a bot", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await POST(request(JSON.stringify({ returning: false, installed: false })));
    expect(JSON.parse(log.mock.calls[0][0]).bot).toBe(true);
  });

  it.each([
    "not json",
    JSON.stringify({ returning: "yes" }),
  ])("refuses %s without logging", async (body) => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const response = await POST(request(body));
    expect(response.status).toBe(400);
    expect(log).not.toHaveBeenCalled();
    expect(countVisit).not.toHaveBeenCalled();
  });
});
