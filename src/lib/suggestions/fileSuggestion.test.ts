import { describe, expect, it, vi } from "vitest";
import {
  createRateLimiter,
  fileSuggestion,
  labelsFor,
  parseSuggestion,
} from "./fileSuggestion";

describe("labelsFor", () => {
  it.each([
    ["/glade", ["enhancement", "glade"]],
    ["/energy-planner/wellness", ["enhancement", "energy-planner"]],
    ["/drift", ["enhancement", "drift"]],
  ])("labels a suggestion from %s with its app", (from, labels) => {
    expect(labelsFor(from)).toEqual(labels);
  });

  it.each([
    [undefined],
    ["/"],
    ["/projects/energy-planner"],
  ])("adds no app label from %s", (from) => {
    expect(labelsFor(from)).toEqual(["enhancement"]);
  });
});

describe("parseSuggestion", () => {
  it("trims and accepts a title and description", () => {
    expect(
      parseSuggestion({
        title: " Hi ",
        description: " There ",
        from: "/glade",
      }),
    ).toEqual({ title: "Hi", description: "There", from: "/glade" });
  });

  it.each([
    [null],
    ["text"],
    [{ title: "", description: "x" }],
    [{ title: "x", description: "   " }],
    [{ title: "x".repeat(101), description: "x" }],
    [{ title: "x", description: "x".repeat(2001) }],
    [{ title: 1, description: "x" }],
  ])("rejects %j", (input) => {
    expect(parseSuggestion(input)).toBeNull();
  });

  it("ignores a from that isn't a string", () => {
    expect(parseSuggestion({ title: "a", description: "b", from: 3 })).toEqual({
      title: "a",
      description: "b",
      from: undefined,
    });
  });
});

describe("fileSuggestion", () => {
  it("creates a labelled issue with the token and returns its number and link", async () => {
    const fetchFn = vi.fn(async () =>
      Response.json(
        { number: 42, html_url: "https://github.com/x/y/issues/42" },
        { status: 201 },
      ),
    );

    const result = await fileSuggestion(
      { title: "Hi", description: "There", from: "/glade" },
      { token: "tkn", fetch: fetchFn },
    );

    expect(result).toEqual({
      number: 42,
      url: "https://github.com/x/y/issues/42",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(
      "https://api.github.com/repos/anniegarvey/portfolio/issues",
    );
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer tkn");
    expect(JSON.parse(String(init.body))).toEqual({
      title: "Hi",
      body: "There",
      labels: ["enhancement", "glade"],
    });
  });

  it("returns null when GitHub refuses", async () => {
    const fetchFn = vi.fn(async () => new Response("nope", { status: 401 }));
    expect(
      await fileSuggestion(
        { title: "a", description: "b" },
        { token: "t", fetch: fetchFn },
      ),
    ).toBeNull();
  });
});

describe("createRateLimiter", () => {
  it("allows a few suggestions per window, then refuses until it passes", () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow("ip", 0)).toBe(true);
    expect(allow("ip", 10)).toBe(true);
    expect(allow("ip", 20)).toBe(false);
    expect(allow("other", 20)).toBe(true);
    expect(allow("ip", 1001)).toBe(true);
  });
});
