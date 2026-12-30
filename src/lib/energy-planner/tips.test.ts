import { beforeEach, describe, expect, it } from "vitest";
import type { Activity } from "./schema";
import {
  forgetTipsShown,
  HIDDEN_TIPS_KEY,
  hideTip,
  hideTipToday,
  isTipHiddenToday,
  loadHiddenTips,
  loadTipLog,
  type PlannerSetup,
  recordTipShown,
  TIP_LOG_KEY,
  TIPS,
  TIPS_FROM_VISIT,
  tipsDue,
  unhideTip,
} from "./tips";

const activity: Activity = {
  id: "a",
  title: "Water the plants",
  energyCost: {},
  createdAt: new Date(2026, 0, 1),
};

// Nothing set up beyond one activity, so no tip is left out
const setup: PlannerSetup = {
  oneOffActivities: [activity],
  repeatingActivities: [],
  energyTypes: [
    { id: "social", label: "Social", color: "#f43f5e", isPreset: true },
  ],
  zones: [{ id: "morning", name: "Morning", order: 0 }],
  burnoutOn: false,
  driveConnected: false,
  finishedLookChosen: false,
  coloursChosen: false,
};

function due(options: Partial<Parameters<typeof tipsDue>[0]> = {}) {
  return tipsDue({
    today: "2026-12-30",
    visitCount: TIPS_FROM_VISIT,
    log: {},
    hidden: [],
    setup,
    ...options,
  }).map((tip) => tip.id);
}

const ids = TIPS.map((tip) => tip.id);

describe("tipsDue", () => {
  it("waits until the second visit, after the welcome screens", () => {
    expect(due({ visitCount: TIPS_FROM_VISIT - 1 })).toEqual([]);
    expect(due()).toEqual(ids);
  });

  it("puts tips not seen yet first, then the one seen longest ago", () => {
    const log = Object.fromEntries(ids.map((id) => [id, ["2026-12-02"]]));
    log.zones = ["2026-12-01"];
    log.jot = [];
    expect(due({ log }).slice(0, 3)).toEqual(["jot", "zones", ids[0]]);
  });

  it("stops a feature tip after two days", () => {
    expect(due({ log: { jot: ["2026-12-01"] } })).toContain("jot");
    expect(due({ log: { jot: ["2026-12-01", "2026-12-02"] } })).not.toContain(
      "jot",
    );
  });

  it("brings a reminder back two weeks after it was last seen", () => {
    const log = { helpers: ["2026-11-01", "2026-11-20", "2026-12-16"] };
    expect(due({ log, today: "2026-12-29" })).not.toContain("helpers");
    expect(due({ log, today: "2026-12-30" })).toContain("helpers");
  });

  it("keeps the same list all day, whatever has been shown", () => {
    const log = {
      "rate-honestly": ["2026-12-30"],
      jot: ["2026-12-01", "2026-12-30"],
    };
    expect(due({ log })).toEqual(due({ log: { jot: ["2026-12-01"] } }));
  });

  it("has nothing to show when every tip has been seen lately", () => {
    const log = Object.fromEntries(
      ids.map((id) => [id, ["2026-12-28", "2026-12-29"]]),
    );
    expect(due({ log })).toEqual([]);
  });

  it("leaves out hidden tips", () => {
    expect(due({ hidden: ["rate-honestly", "jot"] })).toEqual(
      ids.filter((id) => id !== "rate-honestly" && id !== "jot"),
    );
  });

  it.each<[string, Partial<PlannerSetup>]>([
    ["finished-look", { finishedLookChosen: true }],
    [
      "reminder-time",
      { repeatingActivities: [{ ...activity, reminderTime: "09:00" }] },
    ],
    [
      "zones",
      {
        zones: [
          { id: "am", name: "AM", order: 0, description: "Clearest head" },
        ],
      },
    ],
    [
      "energy-types",
      {
        energyTypes: [
          { id: "s", label: "Sensory", color: "#112233", isPreset: false },
        ],
      },
    ],
    [
      "carry-over",
      {
        repeatingActivities: [
          {
            ...activity,
            repeatConfig: { frequency: 1, unit: "weeks", carryOver: true },
          },
        ],
      },
    ],
    ["burnout", { burnoutOn: true }],
    ["backup", { driveConnected: true }],
    ["colours", { coloursChosen: true }],
    ["spare-energy", { oneOffActivities: [] }],
  ])("skips the %s tip when it has nothing to add", (id, change) => {
    expect(due({ setup: { ...setup, ...change } })).toEqual(
      ids.filter((other) => other !== id),
    );
  });
});

describe("remembering tips", () => {
  beforeEach(() => localStorage.clear());

  it("notes each day a tip was shown once, keeping the latest three", () => {
    recordTipShown("jot", "2026-12-01");
    recordTipShown("jot", "2026-12-01");
    expect(loadTipLog()).toEqual({ jot: ["2026-12-01"] });
    for (const day of ["2026-12-02", "2026-12-03", "2026-12-04"]) {
      recordTipShown("jot", day);
    }
    expect(loadTipLog()).toEqual({
      jot: ["2026-12-02", "2026-12-03", "2026-12-04"],
    });
  });

  it("hides a tip for good, until that's undone", () => {
    hideTip("jot");
    hideTip("jot");
    hideTip("zones");
    expect(loadHiddenTips()).toEqual(["jot", "zones"]);
    unhideTip("jot");
    expect(loadHiddenTips()).toEqual(["zones"]);
  });

  it("forgets when some tips were shown", () => {
    recordTipShown("jot", "2026-12-01");
    recordTipShown("zones", "2026-12-01");
    forgetTipsShown(["jot"]);
    expect(loadTipLog()).toEqual({ zones: ["2026-12-01"] });
  });

  it("starts afresh when what's stored can't be read", () => {
    localStorage.setItem(TIP_LOG_KEY, "{oops");
    localStorage.setItem(HIDDEN_TIPS_KEY, '{"not":"a list"}');
    expect(loadTipLog()).toEqual({});
    expect(loadHiddenTips()).toEqual([]);
  });
});

describe("hiding tips for today", () => {
  beforeEach(() => localStorage.clear());

  it("lasts for the rest of the day", () => {
    expect(isTipHiddenToday("2026-12-14")).toBe(false);
    hideTipToday("2026-12-14");
    expect(isTipHiddenToday("2026-12-14")).toBe(true);
    expect(isTipHiddenToday("2026-12-15")).toBe(false);
  });
});
