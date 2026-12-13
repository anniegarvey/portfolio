import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("usePlannerVisitPing", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const load = async () =>
    (await import("./usePlannerVisitPing")).usePlannerVisitPing;

  it("sends one ping per page load", async () => {
    const usePlannerVisitPing = await load();
    renderHook(() => usePlannerVisitPing()).unmount();
    renderHook(() => usePlannerVisitPing());

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/energy-planner/visit");
    expect(init).toMatchObject({ method: "POST", keepalive: true });
    expect(JSON.parse(init.body)).toMatchObject({
      returning: false,
      installed: false,
    });
  });

  it("ignores a failed ping", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const usePlannerVisitPing = await load();
    expect(() => renderHook(() => usePlannerVisitPing())).not.toThrow();
    await Promise.resolve();
  });
});
