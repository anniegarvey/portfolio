import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const valid = { title: "Slower swirls", description: "A calmer speed." };

const request = (body: unknown, ip = "1.2.3.4") =>
  new Request("http://localhost/api/suggestions", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("POST /api/suggestions", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "token");
    fetchMock.mockImplementation(async () =>
      Response.json(
        { number: 7, html_url: "https://github.com/a/b/issues/7" },
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("files the issue and returns its number and link", async () => {
    const res = await POST(request(valid, "10.0.0.1"));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      number: 7,
      url: "https://github.com/a/b/issues/7",
    });
  });

  it("rejects an invalid suggestion", async () => {
    const res = await POST(request({ title: "" }, "10.0.0.2"));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a body that isn't JSON", async () => {
    const res = await POST(request("{", "10.0.0.3"));
    expect(res.status).toBe(400);
  });

  it("quietly drops a bot that fills the hidden field", async () => {
    const res = await POST(
      request({ ...valid, website: "spam.example" }, "10.0.0.4"),
    );
    expect(res.status).toBe(201);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says when filing isn't set up", async () => {
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "");
    const res = await POST(request(valid, "10.0.0.5"));
    expect(res.status).toBe(503);
  });

  it("reports GitHub failures", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 500 }));
    const res = await POST(request(valid, "10.0.0.6"));
    expect(res.status).toBe(502);
  });

  it("limits how often one visitor can file", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await POST(request(valid, "10.0.0.7"))).status);
    }
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });
});
