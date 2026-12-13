import { describe, expect, it } from "vitest";
import {
  createBurnoutCheckIn,
  DEFAULT_WARNING_SIGNS,
  getBurnoutZone,
  ZONE_GUIDANCE,
} from "./burnout";
import { WellnessConfigSchema } from "./schema";

describe("getBurnoutZone", () => {
  const thresholds = { amberAt: 5, redAt: 11 };

  it.each([
    [0, "green"],
    [4, "green"],
    [5, "amber"],
    [10, "amber"],
    [11, "red"],
    [32, "red"],
  ])("%i signs is %s", (count, zone) => {
    expect(getBurnoutZone(count, thresholds)).toBe(zone);
  });
});

describe("DEFAULT_WARNING_SIGNS", () => {
  it("has the sheet's eight signs in each of the four categories", () => {
    expect(DEFAULT_WARNING_SIGNS).toHaveLength(32);
    for (const category of [
      "physical",
      "emotional",
      "cognitive",
      "behavioural",
    ]) {
      expect(
        DEFAULT_WARNING_SIGNS.filter((s) => s.category === category),
      ).toHaveLength(8);
    }
  });

  it("gives every sign a unique id", () => {
    const ids = new Set(DEFAULT_WARNING_SIGNS.map((s) => s.id));
    expect(ids.size).toBe(DEFAULT_WARNING_SIGNS.length);
  });
});

describe("createBurnoutCheckIn", () => {
  it("starts on, with the default signs and traffic light", () => {
    const levels = { daily: ["Tea"], weekly: [], afterBurnout: [] };
    expect(createBurnoutCheckIn(levels)).toEqual({
      enabled: true,
      signs: DEFAULT_WARNING_SIGNS,
      amberAt: 5,
      redAt: 11,
      levels,
    });
  });

  it("starts with empty levels when none are given", () => {
    expect(createBurnoutCheckIn().levels).toEqual({
      daily: [],
      weekly: [],
      afterBurnout: [],
    });
  });
});

describe("ZONE_GUIDANCE", () => {
  it("points each zone at the matching recovery level", () => {
    expect(ZONE_GUIDANCE.green.level).toBe("daily");
    expect(ZONE_GUIDANCE.amber.level).toBe("weekly");
    expect(ZONE_GUIDANCE.red.level).toBe("afterBurnout");
  });
});

describe("schemas", () => {
  it("accept a config with a burnout check-in, so backups round-trip", () => {
    const config = {
      enabled: true,
      anchorDate: "2026-01-01",
      frequency: 1,
      unit: "weeks",
      metrics: [],
      burnout: createBurnoutCheckIn(),
    };
    expect(WellnessConfigSchema.parse(config)).toEqual(config);
  });

  it("still accept configs saved before burnout check-ins existed", () => {
    expect(
      WellnessConfigSchema.safeParse({
        enabled: true,
        anchorDate: "2026-01-01",
        frequency: 1,
        unit: "weeks",
        metrics: [],
      }).success,
    ).toBe(true);
  });
});
