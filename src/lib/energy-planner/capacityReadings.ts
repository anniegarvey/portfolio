import type {
  CapacityReading,
  DayPlan,
  EnergyTypeConfig,
  EnergyTypeIcon,
} from "./schema";

/**
 * How long after the starting pace the day plan offers a recheck, if no
 * activity has been completed first. Sleep inertia and the first coffee
 * usually settle within 60 to 90 minutes of waking.
 */
export const RECHECK_AFTER_MINUTES = 90;

/**
 * The shortest gap between the starting pace and a recheck offer, even once
 * an activity is done, so ticking off tasks straight after setting the pace
 * doesn't bring an instant, pointless prompt.
 */
export const MIN_MINUTES_BEFORE_RECHECK = 30;

/** Quick picks for "What changed it?" on a recheck. */
export const CHANGE_REASONS = [
  "Coffee or food",
  "Moved around",
  "Rested",
  "Settled in",
  "Something draining",
  "Nothing in particular",
] as const;

/**
 * Observable signals to notice when a number is hard to pick, and an icon,
 * by energy type. Matched on the type's id or label so renamed presets (and
 * types stored before icons and custom signals existed) still match.
 */
const PRESET_DETAILS: {
  match: RegExp;
  icon: EnergyTypeIcon;
  questions: string[];
}[] = [
  {
    match: /physical|body/i,
    icon: "activity",
    questions: [
      "Am I hungry, shaky, heavy, tense or in pain?",
      "Does standing or moving feel restoring or effortful?",
      "Do I need food, rest, warmth or less stimulation?",
    ],
  },
  {
    match: /social/i,
    icon: "users",
    questions: [
      "Does the thought of talking to someone feel neutral, effortful or aversive?",
      "Could I manage back-and-forth conversation?",
      "Would messages be easier than calls or meetings?",
    ],
  },
  {
    match: /exec/i,
    icon: "brain",
    questions: [
      "Can I choose between two options?",
      "Can I begin a familiar task?",
      "Can I hold one instruction in mind?",
      "Does the task need to be smaller, visible or structured for me?",
    ],
  },
];

function presetFor(type: EnergyTypeConfig) {
  return PRESET_DETAILS.find(
    ({ match }) => match.test(type.id) || match.test(type.label),
  );
}

/** The type's own signals once edited, otherwise its preset's. */
export function getSignalQuestions(type: EnergyTypeConfig): string[] {
  return type.signals ?? presetFor(type)?.questions ?? [];
}

export function getEnergyTypeIcon(type: EnergyTypeConfig): EnergyTypeIcon {
  return type.icon ?? presetFor(type)?.icon ?? "zap";
}

/**
 * Whether the day plan should offer a recheck: there is a starting pace and
 * nothing since, and its due time has come (see `recheckDueAt`).
 */
export function isRecheckDue(
  readings: CapacityReading[],
  completedCount: number,
  now: Date,
): boolean {
  if (readings.length !== 1) return false;
  return now.getTime() >= recheckDueAt(readings[0], completedCount).getTime();
}

/**
 * When the recheck is offered: after the full delay, or sooner once an
 * activity has been completed (a natural moment to notice what's left), but
 * never within the minimum gap.
 */
export function recheckDueAt(
  start: CapacityReading,
  completedCount: number,
): Date {
  const minutes =
    completedCount > 0 ? MIN_MINUTES_BEFORE_RECHECK : RECHECK_AFTER_MINUTES;
  return new Date(new Date(start.at).getTime() + minutes * 60_000);
}

/** "8:05" in the viewer's locale */
export function formatReadingTime(at: string): string {
  return new Date(at).toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export interface ReadingDay {
  date: string;
  readings: CapacityReading[];
  /** Per energy type: latest reading minus the first. */
  change: Record<string, number>;
}

/** Days with readings, newest first, each with how far the day moved. */
export function summariseReadingDays(
  plans: Pick<DayPlan, "date" | "capacityReadings">[],
): ReadingDay[] {
  return plans
    .filter((p) => (p.capacityReadings?.length ?? 0) > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p) => {
      const readings = [...(p.capacityReadings ?? [])].sort((a, b) =>
        a.at.localeCompare(b.at),
      );
      const first = readings[0].capacity;
      const last = readings[readings.length - 1].capacity;
      const change: Record<string, number> = {};
      for (const id of new Set([...Object.keys(first), ...Object.keys(last)])) {
        change[id] = (last[id] ?? 0) - (first[id] ?? 0);
      }
      return { date: p.date, readings, change };
    });
}

/**
 * Of the days that were rechecked, how many saw some energy rise after the
 * starting pace: a rough sign of how much the first reading is grogginess.
 */
export function countDaysThatRose(days: ReadingDay[]): {
  rose: number;
  rechecked: number;
} {
  const rechecked = days.filter((d) => d.readings.length > 1);
  return {
    rechecked: rechecked.length,
    rose: rechecked.filter((d) => Object.values(d.change).some((v) => v > 0))
      .length,
  };
}
