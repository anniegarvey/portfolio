import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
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
