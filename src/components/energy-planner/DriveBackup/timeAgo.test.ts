import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = Date.parse("2026-11-30T12:00:00Z");
const ago = (ms: number) => timeAgo(new Date(now - ms).toISOString(), now);

describe("timeAgo", () => {
  it.each([
    [10_000, "just now"],
    [5 * 60_000, "5 minutes ago"],
    [3 * 3_600_000, "3 hours ago"],
    [30 * 3_600_000, "yesterday"],
    [72 * 3_600_000, "3 days ago"],
  ])("%i ms ago reads %s", (ms, text) => {
    expect(ago(ms)).toBe(text);
  });
});
