import { describe, expect, it } from "vitest";
import type { PlannedInstance } from "@/lib/energy-planner/schema";
import { mergeInstancesWithOrder, projectedInstanceId } from "./dayPlanUtils";

describe("projectedInstanceId", () => {
  it("returns a valid UUID", () => {
    const id = projectedInstanceId("act-1", "2026-01-15");
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("is deterministic for the same inputs", () => {
    expect(projectedInstanceId("act-1", "2026-01-15")).toBe(
      projectedInstanceId("act-1", "2026-01-15"),
    );
  });

  it("differs for different activity IDs", () => {
    expect(projectedInstanceId("act-1", "2026-01-15")).not.toBe(
      projectedInstanceId("act-2", "2026-01-15"),
    );
  });

  it("differs for different dates", () => {
    expect(projectedInstanceId("act-1", "2026-01-15")).not.toBe(
      projectedInstanceId("act-1", "2026-01-16"),
    );
  });
});

describe("mergeInstancesWithOrder", () => {
  const makeInstance = (id: string): PlannedInstance => ({
    id,
    sourceActivityId: `src-${id}`,
    completed: false,
  });

  it("returns instances as-is when no stored order", () => {
    const instances = [makeInstance("a"), makeInstance("b")];
    expect(mergeInstancesWithOrder(instances, undefined)).toEqual(instances);
  });

  it("returns instances as-is when stored order is empty", () => {
    const instances = [makeInstance("a"), makeInstance("b")];
    expect(mergeInstancesWithOrder(instances, [])).toEqual(instances);
  });

  it("places stored-order instances first, appends new ones", () => {
    const a = makeInstance("a");
    const b = makeInstance("b");
    const c = makeInstance("c");
    const result = mergeInstancesWithOrder([a, b, c], ["b", "a"]);
    expect(result.map((i) => i.id)).toEqual(["b", "a", "c"]);
  });

  it("skips IDs in storedOrder that no longer exist", () => {
    const a = makeInstance("a");
    const b = makeInstance("b");
    const result = mergeInstancesWithOrder([a, b], ["deleted", "b", "a"]);
    expect(result.map((i) => i.id)).toEqual(["b", "a"]);
  });
});
