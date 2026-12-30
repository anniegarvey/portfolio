import { z } from "zod";
import type { Activity, EnergyTypeConfig, ZoneConfig } from "./schema";

// At most one tip a visit, in the energy check-in dialog. The first visit has
// the welcome screens instead, so tips start on the second day the planner is
// opened. Visits are counted once a day (see installTip.ts).

export const TIPS_KEY = "energy-planner-tips";
/** The last days each tip was shown on, by tip id. */
export const TIP_LOG_KEY = "energy-planner-tip-log";
/** The ids of tips marked "Don't show again". */
export const HIDDEN_TIPS_KEY = "energy-planner-hidden-tips";
const TIP_HIDDEN_ON_KEY = "energy-planner-tip-hidden-on";

export const TIPS_FROM_VISIT = 2;
// Twice, in case the first was on a foggy morning
export const FEATURE_TIP_VISITS = 2;
export const REMINDER_GAP_DAYS = 14;

/** The id of the setting for how finished activities look, for links to it. */
export const FINISHED_LOOK_ANCHOR = "finished-look";

/** What someone already uses, so tips can leave it out. */
export interface PlannerSetup {
  oneOffActivities: Activity[];
  repeatingActivities: Activity[];
  energyTypes: EnergyTypeConfig[];
  zones: ZoneConfig[];
  burnoutOn: boolean;
  driveConnected: boolean;
  finishedLookChosen: boolean;
  coloursChosen: boolean;
}

export interface Tip {
  id: string;
  /**
   * "feature" tips teach something once, so they stop after
   * FEATURE_TIP_VISITS. "reminder" tips stay useful, so they come back.
   */
  kind: "feature" | "reminder";
  text: string;
  cta?: { label: string; href: string };
  /** Leaves the tip out, such as when what it suggests is already set up. */
  skipIf?: (setup: PlannerSetup) => boolean;
}

export const TIPS: Tip[] = [
  {
    id: "rate-honestly",
    kind: "reminder",
    text: "Low energy readings are fine. A recheck later in the day shows how it's really going, and the plan follows.",
    cta: { label: "How a day works", href: "/energy-planner/about/day" },
  },
  {
    id: "first-step",
    kind: "reminder",
    text: "Activities that keep getting put off can have a tiny first step, shown right on the card.",
    cta: {
      label: "Hard-to-start tasks",
      href: "/energy-planner/about/hard-to-start",
    },
  },
  {
    id: "jot",
    kind: "feature",
    text: "Jot ideas in the box at the top of the plan. They wait on the ideas shelf until you drag them into a zone.",
    cta: {
      label: "Ideas, repeats and trends",
      href: "/energy-planner/about/ideas-repeats-trends",
    },
  },
  {
    id: "finished-look",
    kind: "feature",
    text: 'Finished activities can grow a flower, soak in colour or just be crossed out. Pick one under "When you finish an activity" in settings.',
    cta: {
      label: "Choose an effect",
      href: `/energy-planner/settings#${FINISHED_LOOK_ANCHOR}`,
    },
    skipIf: (setup) => setup.finishedLookChosen,
  },
  {
    id: "helpers",
    kind: "reminder",
    text: "Helpers like music or coffee can go on activities. Ones that share a helper can go back to back, to make switching easier.",
    cta: {
      label: "About helpers",
      href: "/energy-planner/about/hard-to-start",
    },
  },
  {
    id: "reminder-time",
    kind: "feature",
    text: "Easy to lose track of time? Give an activity a reminder time when you add or edit it, and you'll get a notification.",
    cta: {
      label: "About reminders",
      href: "/energy-planner/about/hard-to-start",
    },
    skipIf: (setup) =>
      [...setup.oneOffActivities, ...setup.repeatingActivities].some(
        (activity) => activity.reminderTime,
      ),
  },
  {
    id: "ease-off",
    kind: "reminder",
    text: "Too much today? Moving or skipping something is part of planning, and it earns a point.",
    cta: { label: "How a day works", href: "/energy-planner/about/day" },
  },
  {
    id: "zones",
    kind: "feature",
    text: 'Give your zones descriptions, like "Clearest head", as a hint for when things are easiest.',
    cta: { label: "Edit zones", href: "/energy-planner/settings" },
    skipIf: (setup) => setup.zones.some((zone) => zone.description),
  },
  {
    id: "energy-types",
    kind: "feature",
    text: "Run low on something else, like Sensory energy? You can edit the energy types or add your own.",
    cta: { label: "Edit energy types", href: "/energy-planner/settings" },
    skipIf: (setup) => setup.energyTypes.some((type) => !type.isPreset),
  },
  {
    id: "look-back",
    kind: "reminder",
    text: "Curious how things have been? The Wellness page charts your last 30 days of energy, and what changed it.",
    cta: { label: "See your trends", href: "/energy-planner/wellness" },
  },
  {
    id: "carry-over",
    kind: "feature",
    text: 'Tick "Carry over if missed" on a repeating activity, and a missed one waits for you until you do it or skip it.',
    cta: {
      label: "About repeats",
      href: "/energy-planner/about/ideas-repeats-trends",
    },
    skipIf: (setup) =>
      setup.repeatingActivities.some(
        (activity) => activity.repeatConfig?.carryOver,
      ),
  },
  {
    id: "burnout",
    kind: "feature",
    text: "There's an optional burnout check-in alongside the wellness check, with early warning signs to tick.",
    cta: { label: "Set it up", href: "/energy-planner/settings" },
    skipIf: (setup) => setup.burnoutOn,
  },
  {
    id: "spare-energy",
    kind: "reminder",
    text: 'A little energy spare? Sort your ideas by "Least energy first" to find something small.',
    skipIf: (setup) => setup.oneOffActivities.length === 0,
  },
  {
    id: "shift-repeats",
    kind: "feature",
    text: 'Behind on something that repeats? Use the arrow on its card and pick "Tomorrow onwards", and the later repeats shift too.',
  },
  {
    id: "backup",
    kind: "feature",
    text: "Using more than one device, or worried about losing your data? Back up to your own Google Drive.",
    cta: { label: "Set up backup", href: "/energy-planner/settings" },
    skipIf: (setup) => setup.driveConnected,
  },
  {
    id: "colours",
    kind: "feature",
    text: 'Change the colours with "Theme and colours" in the site menu. Hush has nearly no colour, and Clear has the strongest contrast.',
    skipIf: (setup) => setup.coloursChosen,
  },
  {
    id: "points",
    kind: "feature",
    text: "Finishing activities and checking in earn points to spend in small games. Easing off earns a little too.",
    cta: { label: "Points and games", href: "/energy-planner/about/points" },
  },
];

const TipLogSchema = z.record(z.string(), z.array(z.string()));
type TipLog = z.infer<typeof TipLogSchema>;
const HiddenTipsSchema = z.array(z.string());

function parseStored<T>(
  schema: z.ZodType<T>,
  stored: string | null,
  fallback: T,
): T {
  try {
    return schema.parse(JSON.parse(stored ?? ""));
  } catch {
    return fallback;
  }
}

export function loadTipLog(): TipLog {
  return parseStored(TipLogSchema, localStorage.getItem(TIP_LOG_KEY), {});
}

export function parseHiddenTips(stored: string | null): string[] {
  return parseStored(HiddenTipsSchema, stored, []);
}

export function loadHiddenTips(): string[] {
  return parseHiddenTips(localStorage.getItem(HIDDEN_TIPS_KEY));
}

const DAY_MS = 24 * 60 * 60 * 1000;

function isDue(tip: Tip, earlierDays: string[], today: string): boolean {
  if (tip.kind === "feature") return earlierDays.length < FEATURE_TIP_VISITS;
  const last = earlierDays.at(-1);
  return (
    !last || Date.parse(today) - Date.parse(last) >= REMINDER_GAP_DAYS * DAY_MS
  );
}

/**
 * The tips to show today, the one seen longest ago first, so a new tip comes
 * up on the next visit. What's been shown today doesn't change the list, so
 * the check-in opens on the same tip all day.
 */
export function tipsDue({
  today,
  visitCount,
  log,
  hidden,
  setup,
}: {
  today: string;
  visitCount: number;
  log: TipLog;
  hidden: string[];
  setup: PlannerSetup;
}): Tip[] {
  if (visitCount < TIPS_FROM_VISIT) return [];
  const earlierDays = (tip: Tip) =>
    (log[tip.id] ?? []).filter((day) => day !== today);
  const lastSeen = (tip: Tip) => earlierDays(tip).at(-1) ?? "";
  return TIPS.filter(
    (tip) =>
      !(hidden.includes(tip.id) || tip.skipIf?.(setup)) &&
      isDue(tip, earlierDays(tip), today),
  ).sort((a, b) => lastSeen(a).localeCompare(lastSeen(b)));
}

/** Notes that a tip was on screen today. */
export function recordTipShown(id: string, today: string): void {
  const log = loadTipLog();
  const days = log[id] ?? [];
  if (days.includes(today)) return;
  // Enough to tell a tip's earlier showings from today's
  log[id] = [...days, today].slice(-(FEATURE_TIP_VISITS + 1));
  localStorage.setItem(TIP_LOG_KEY, JSON.stringify(log));
}

/** "Don't show again", until it's undone or brought back in settings. */
export function hideTip(id: string): void {
  const hidden = [...new Set([...loadHiddenTips(), id])];
  localStorage.setItem(HIDDEN_TIPS_KEY, JSON.stringify(hidden));
}

export function unhideTip(id: string): void {
  const hidden = loadHiddenTips().filter((other) => other !== id);
  localStorage.setItem(HIDDEN_TIPS_KEY, JSON.stringify(hidden));
}

/** Forgets when these tips were shown, so they all come round again. */
export function forgetTipsShown(ids: string[]): void {
  const log = Object.entries(loadTipLog()).filter(([id]) => !ids.includes(id));
  localStorage.setItem(TIP_LOG_KEY, JSON.stringify(Object.fromEntries(log)));
}

export function isTipHiddenToday(today: string): boolean {
  return localStorage.getItem(TIP_HIDDEN_ON_KEY) === today;
}

export function hideTipToday(today: string): void {
  localStorage.setItem(TIP_HIDDEN_ON_KEY, today);
}
