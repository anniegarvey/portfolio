import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The module keeps its AudioContext and mute setting once read, so each test
// loads a fresh copy.
async function loadSound() {
  vi.resetModules();
  return import("./sound");
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getAudioContext", () => {
  it("shares one AudioContext while sound is on", async () => {
    vi.stubGlobal("AudioContext", class {});
    const { getAudioContext } = await loadSound();

    const ctx = getAudioContext();
    expect(ctx).not.toBeNull();
    expect(getAudioContext()).toBe(ctx);
  });

  it("gives nothing to play through when muted", async () => {
    vi.stubGlobal("AudioContext", class {});
    const { getAudioContext, setSoundMuted } = await loadSound();

    setSoundMuted(true);
    expect(getAudioContext()).toBeNull();
  });

  it("gives nothing where Web Audio is unavailable", async () => {
    vi.stubGlobal(
      "AudioContext",
      vi.fn(() => {
        throw new Error("not supported");
      }),
    );
    const { getAudioContext } = await loadSound();

    expect(getAudioContext()).toBeNull();
  });
});

describe("mute setting", () => {
  it("remembers the choice in this browser", async () => {
    const first = await loadSound();
    first.setSoundMuted(true);
    expect(localStorage.getItem(first.SOUND_MUTED_KEY)).toBe("true");

    // A fresh load (the next visit) picks the setting back up.
    const reloaded = await loadSound();
    expect(reloaded.isSoundMuted()).toBe(true);
  });

  it("defaults to sound on when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { isSoundMuted } = await loadSound();

    expect(isSoundMuted()).toBe(false);
    vi.restoreAllMocks();
  });

  it("keeps the hook in step with the toggle", async () => {
    const { setSoundMuted, useSoundMuted } = await loadSound();
    const { result } = renderHook(() => useSoundMuted());
    expect(result.current).toBe(false);

    act(() => setSoundMuted(true));
    expect(result.current).toBe(true);

    act(() => setSoundMuted(false));
    expect(result.current).toBe(false);
  });
});

describe("a context made before the browser allows sound", () => {
  it("resumes on the gesture that follows", async () => {
    const resume = vi.fn();
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "suspended";
        resume = resume;
      },
    );
    const { getAudioContext } = await loadSound();

    getAudioContext();
    expect(resume).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("touchend"));
    expect(resume).toHaveBeenCalledTimes(1);
  });
});

describe("whenSoundCanPlay", () => {
  function stubActivation(isActive: boolean) {
    vi.stubGlobal("navigator", { userActivation: { isActive } });
  }

  it("waits for the first click, then runs once", async () => {
    vi.stubGlobal("AudioContext", class {});
    const { whenSoundCanPlay } = await loadSound();
    const start = vi.fn();

    whenSoundCanPlay(start);
    expect(start).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("click"));
    window.dispatchEvent(new Event("keydown"));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("takes a key press too, but not one the browser discounts", async () => {
    vi.stubGlobal("AudioContext", class {});
    const { whenSoundCanPlay } = await loadSound();
    const start = vi.fn();

    whenSoundCanPlay(start);
    stubActivation(false);
    window.dispatchEvent(new Event("keydown"));
    expect(start).not.toHaveBeenCalled();
    stubActivation(true);
    window.dispatchEvent(new Event("keydown"));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("stops waiting when cancelled", async () => {
    vi.stubGlobal("AudioContext", class {});
    const { whenSoundCanPlay } = await loadSound();
    const start = vi.fn();

    whenSoundCanPlay(start)();
    window.dispatchEvent(new Event("click"));
    expect(start).not.toHaveBeenCalled();
  });

  it("runs at once when sound is already going", async () => {
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
      },
    );
    const { getAudioContext, whenSoundCanPlay } = await loadSound();
    const start = vi.fn();

    getAudioContext();
    whenSoundCanPlay(start);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("runs at once when muted, or where there is no Web Audio", async () => {
    const start = vi.fn();
    vi.stubGlobal("AudioContext", undefined);
    (await loadSound()).whenSoundCanPlay(start);
    expect(start).toHaveBeenCalledTimes(1);

    vi.stubGlobal("AudioContext", class {});
    const { setSoundMuted, whenSoundCanPlay } = await loadSound();
    setSoundMuted(true);
    whenSoundCanPlay(start);
    expect(start).toHaveBeenCalledTimes(2);
  });
});
