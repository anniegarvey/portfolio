import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { getTodayDateString } from "@/lib/date";
import { readSave, writeSave } from "./storage";

const KEY = "test-game";
const Schema = z.object({ coins: z.number(), hats: z.number().default(0) });

beforeEach(() => {
  localStorage.clear();
});

describe("readSave and writeSave", () => {
  it("round-trips a state", () => {
    writeSave(KEY, { coins: 3, hats: 1 });
    expect(readSave(KEY, Schema)).toEqual({ coins: 3, hats: 1 });
  });

  it("returns null when nothing is stored", () => {
    expect(readSave(KEY, Schema)).toBeNull();
  });

  it("returns null for unparseable JSON", () => {
    localStorage.setItem(KEY, "{ not json");
    expect(readSave(KEY, Schema)).toBeNull();
  });

  it("returns null for a state that fails the schema", () => {
    localStorage.setItem(KEY, JSON.stringify({ coins: "lots" }));
    expect(readSave(KEY, Schema)).toBeNull();
  });

  it("fills in the schema's defaults for an older save", () => {
    localStorage.setItem(KEY, JSON.stringify({ coins: 3 }));
    expect(readSave(KEY, Schema)).toEqual({ coins: 3, hats: 0 });
  });

  it("does nothing on the server", () => {
    vi.stubGlobal("window", undefined);
    writeSave(KEY, { coins: 3, hats: 1 });
    const onServer = readSave(KEY, Schema);
    vi.unstubAllGlobals();

    expect(onServer).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe("a save that can't be read", () => {
  const COPY_KEY = `${KEY}-unreadable-${getTodayDateString()}`;

  it.each([
    ["unparseable JSON", "{ not json"],
    ["a failed schema check", JSON.stringify({ coins: "lots" })],
  ])("is copied, so a new game can't overwrite it: %s", (_reason, raw) => {
    localStorage.setItem(KEY, raw);
    readSave(KEY, Schema);
    writeSave(KEY, { coins: 0, hats: 0 });

    expect(localStorage.getItem(COPY_KEY)).toBe(raw);
  });

  it("keeps the first copy of the day, which is the longest-played game", () => {
    localStorage.setItem(KEY, "first");
    readSave(KEY, Schema);
    localStorage.setItem(KEY, "second");
    readSave(KEY, Schema);

    expect(localStorage.getItem(COPY_KEY)).toBe("first");
  });

  it("still lets the game start when there is no room for a copy", () => {
    localStorage.setItem(KEY, "{ not json");
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("full", "QuotaExceededError");
      });
    const loaded = readSave(KEY, Schema);
    setItem.mockRestore();

    expect(loaded).toBeNull();
  });

  it("makes no copy of a save it can read, or when there is none", () => {
    readSave(KEY, Schema);
    writeSave(KEY, { coins: 3, hats: 1 });
    readSave(KEY, Schema);

    expect(Object.keys(localStorage)).toEqual([KEY]);
  });
});
