import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("sounds", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not throw when AudioContext constructor throws", async () => {
    vi.stubGlobal(
      "AudioContext",
      vi.fn(() => {
        throw new Error("not supported");
      }),
    );

    const { playBigWinSound, playCollectSound, playLandSound } = await import(
      "./sounds"
    );
    expect(() => playCollectSound()).not.toThrow();
    expect(() => playLandSound(3, 40)).not.toThrow();
    expect(() => playBigWinSound()).not.toThrow();
  });

  it("does not throw when AudioContext is unavailable", async () => {
    vi.stubGlobal("AudioContext", undefined);

    const { playBigWinSound, playCollectSound, playLandSound } = await import(
      "./sounds"
    );
    expect(() => playCollectSound()).not.toThrow();
    expect(() => playLandSound(3, 40)).not.toThrow();
    expect(() => playBigWinSound()).not.toThrow();
  });

  it("climbs one step per coin, spreading big rewards over the ladder", async () => {
    const { ladderStep } = await import("./sounds");
    expect([0, 1, 2, 5].map((i) => ladderStep(i, 6))).toEqual([0, 1, 2, 5]);
    expect(ladderStep(0, 40)).toBe(0);
    expect(ladderStep(39, 40)).toBe(14);
    expect(ladderStep(20, 40)).toBe(7);
  });
});
