import { describe, expect, it } from "vitest";
import type { EnergyPlannerExportData } from "@/components/energy-planner/ImportExport/ImportExport.utils";
import { mergeBackups } from "./mergeBackups";

const backup = (data: Record<string, unknown>) =>
  ({ version: "9.0.0", exportDate: "", data }) as EnergyPlannerExportData;

const activity = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  title: id,
  ...extra,
});

const plan = (instances: { id: string; completed?: boolean }[]) => ({
  dailyCapacity: { physical: 50 },
  plannedInstances: instances,
});

describe("mergeBackups", () => {
  it("keeps settings changed on either device, this one winning a clash", () => {
    const base = backup({ plannerSettings: { tips: "on", sort: "newest" } });
    const local = backup({ plannerSettings: { tips: "off", sort: "newest" } });
    const remote = backup({
      plannerSettings: { tips: "on", sort: "oldest", jot: "off" },
    });

    expect(mergeBackups(base, local, remote).data.plannerSettings).toEqual({
      tips: "off",
      sort: "oldest",
      jot: "off",
    });
    expect(mergeBackups(undefined, local, remote).data.plannerSettings).toEqual(
      { tips: "off", sort: "newest", jot: "off" },
    );
  });

  it.each([
    ["2026-01-02", "2026-01-03", "2026-01-03"],
    ["2026-01-03", "2026-01-02", "2026-01-03"],
    ["2026-01-02", null, "2026-01-02"],
    [undefined, "2026-01-02", "2026-01-02"],
    [undefined, undefined, null],
  ])("keeps the later last active date of %s and %s", (l, r, expected) => {
    expect(
      mergeBackups(
        backup({ lastActiveDate: "2026-01-01" }),
        backup({ lastActiveDate: l }),
        backup({ lastActiveDate: r }),
      ).data.lastActiveDate,
    ).toBe(expected);
  });

  it("keeps records added on either device", () => {
    const base = backup({ oneOffActivities: [activity("a")] });
    const local = backup({ oneOffActivities: [activity("a"), activity("b")] });
    const remote = backup({ oneOffActivities: [activity("a"), activity("c")] });

    const merged = mergeBackups(base, local, remote);

    expect(merged.data.oneOffActivities?.map((a) => a.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("keeps a deletion made on one device", () => {
    const base = backup({ oneOffActivities: [activity("a"), activity("b")] });
    const local = backup({ oneOffActivities: [activity("a")] });
    const remote = backup({ oneOffActivities: [activity("a"), activity("b")] });

    expect(
      mergeBackups(base, local, remote).data.oneOffActivities?.map((a) => a.id),
    ).toEqual(["a"]);
  });

  it("brings back a record edited on one device and deleted on the other", () => {
    const base = backup({ oneOffActivities: [activity("a")] });
    const local = backup({ oneOffActivities: [] });
    const remote = backup({
      oneOffActivities: [activity("a", { title: "Renamed" })],
    });

    expect(mergeBackups(base, local, remote).data.oneOffActivities).toEqual([
      activity("a", { title: "Renamed" }),
    ]);
  });

  it("keeps different fields of one record edited on each device", () => {
    const base = backup({
      oneOffActivities: [activity("a", { firstStep: "" })],
    });
    const local = backup({
      oneOffActivities: [activity("a", { title: "New title", firstStep: "" })],
    });
    const remote = backup({
      oneOffActivities: [activity("a", { firstStep: "Open it" })],
    });

    expect(mergeBackups(base, local, remote).data.oneOffActivities).toEqual([
      activity("a", { title: "New title", firstStep: "Open it" }),
    ]);
  });

  it("lets this device win when both changed the same field", () => {
    const base = backup({ oneOffActivities: [activity("a")] });
    const local = backup({ oneOffActivities: [activity("a", { title: "L" })] });
    const remote = backup({
      oneOffActivities: [activity("a", { title: "R" })],
    });

    expect(
      mergeBackups(base, local, remote).data.oneOffActivities?.[0].title,
    ).toBe("L");
  });

  it("merges the same day's plan instance by instance", () => {
    const today = "2026-12-01";
    const base = backup({
      dayPlans: [{ date: today, plan: plan([{ id: "1" }]) }],
    });
    const local = backup({
      dayPlans: [{ date: today, plan: plan([{ id: "1", completed: true }]) }],
    });
    const remote = backup({
      dayPlans: [{ date: today, plan: plan([{ id: "1" }, { id: "2" }]) }],
    });

    expect(mergeBackups(base, local, remote).data.dayPlans).toEqual([
      {
        date: today,
        plan: plan([{ id: "1", completed: true }, { id: "2" }]),
      },
    ]);
  });

  it("moves an activity between lists without doubling it", () => {
    const repeat = { repeatConfig: { frequency: 1 } };
    const base = backup({
      oneOffActivities: [activity("a")],
      repeatingActivities: [],
    });
    const local = backup({
      oneOffActivities: [],
      repeatingActivities: [activity("a", repeat)],
    });
    const remote = base;

    const merged = mergeBackups(base, local, remote).data;

    expect(merged.oneOffActivities).toEqual([]);
    expect(merged.repeatingActivities).toEqual([activity("a", repeat)]);
  });

  it("adds up points earned on each device since the last sync", () => {
    expect(
      mergeBackups(
        backup({ points: 100 }),
        backup({ points: 130 }),
        backup({ points: 90 }),
      ).data.points,
    ).toBe(120);
  });

  it("never merges points below zero", () => {
    expect(
      mergeBackups(
        backup({ points: 100 }),
        backup({ points: 0 }),
        backup({ points: 0 }),
      ).data.points,
    ).toBe(0);
  });

  it("takes game saves whole, never mixing two", () => {
    const base = backup({ gladeGameState: { a: 1, b: 1 } });
    const local = backup({ gladeGameState: { a: 2, b: 1 } });
    const remote = backup({ gladeGameState: { a: 1, b: 2 } });

    expect(mergeBackups(base, local, remote).data.gladeGameState).toEqual({
      a: 2,
      b: 1,
    });
  });

  it("takes the other device's game save when this one hasn't played", () => {
    const base = backup({ gladeGameState: { a: 1 } });
    const remote = backup({ gladeGameState: { a: 5 } });

    expect(mergeBackups(base, base, remote).data.gladeGameState).toEqual({
      a: 5,
    });
  });

  describe("first sync, with no shared history", () => {
    it("keeps everything from both devices", () => {
      const local = backup({ oneOffActivities: [activity("a")], points: 10 });
      const remote = backup({ oneOffActivities: [activity("b")], points: 40 });

      const merged = mergeBackups(undefined, local, remote).data;

      expect(merged.oneOffActivities?.map((a) => a.id)).toEqual(["a", "b"]);
      expect(merged.points).toBe(40);
    });

    it("fills an empty new device from the backup", () => {
      const local = backup({
        oneOffActivities: null,
        points: null,
        gladeGameState: null,
      });
      const remote = backup({
        oneOffActivities: [activity("b")],
        points: 40,
        gladeGameState: { a: 1 },
      });

      const merged = mergeBackups(undefined, local, remote).data;

      expect(merged.oneOffActivities).toEqual([activity("b")]);
      expect(merged.points).toBe(40);
      expect(merged.gladeGameState).toEqual({ a: 1 });
    });
  });

  it("compares dates the way Drive returns them", () => {
    const created = new Date("2026-11-01T00:00:00Z");
    const local = backup({
      oneOffActivities: [activity("a", { createdAt: created })],
    });
    const remote = backup({
      oneOffActivities: [activity("a", { createdAt: created.toISOString() })],
    });

    expect(mergeBackups(remote, local, remote).data.oneOffActivities).toEqual(
      remote.data.oneOffActivities,
    );
  });

  it("keeps a value only one side has", () => {
    expect(
      mergeBackups(backup({}), backup({}), backup({ zones: [{ id: "z" }] }))
        .data.zones,
    ).toEqual([{ id: "z" }]);
  });

  it("gives null for points neither device has", () => {
    expect(
      mergeBackups(undefined, backup({}), backup({})).data.points,
    ).toBeNull();
  });
});
