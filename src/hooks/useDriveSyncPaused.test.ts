import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetDrive, saveDriveState } from "@/lib/energy-planner/driveBackup";
import { useDriveSyncPaused } from "./useDriveSyncPaused";

const giveToken = (lastsMs: number) =>
  localStorage.setItem(
    "drive-backup-token",
    JSON.stringify({ token: "tok", expiresAt: Date.now() + lastsMs }),
  );

describe("useDriveSyncPaused", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  });
  afterEach(() => vi.useRealTimers());

  it("is false when Drive was never connected", () => {
    expect(renderHook(() => useDriveSyncPaused()).result.current).toBe(false);
  });

  it("is false on the server, which can't see the connection", () => {
    saveDriveState({ connected: true });
    const Probe = () => String(useDriveSyncPaused());
    expect(renderToString(createElement(Probe))).toBe("false");
  });

  it("turns true by itself when Google's permission runs out", () => {
    saveDriveState({ connected: true });
    giveToken(60 * 60_000);
    const { result } = renderHook(() => useDriveSyncPaused());
    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(60 * 60_000);
    });
    expect(result.current).toBe(true);
  });

  it("clears as soon as a sync succeeds", () => {
    saveDriveState({ connected: true });
    const { result } = renderHook(() => useDriveSyncPaused());
    expect(result.current).toBe(true);

    act(() => {
      giveToken(60 * 60_000);
      saveDriveState({ connected: true });
    });
    expect(result.current).toBe(false);
  });

  it("clears on disconnecting", async () => {
    saveDriveState({ connected: true });
    const { result } = renderHook(() => useDriveSyncPaused());

    await act(() => forgetDrive());
    expect(result.current).toBe(false);
  });
});
