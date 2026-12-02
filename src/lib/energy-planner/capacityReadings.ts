import type { CapacityReading, DayPlan, EnergyTypeConfig } from "./schema";

/**
 * How long after the starting pace the day plan offers a recheck, if no
 * activity has been completed first. Sleep inertia and the first coffee
 * usually settle within 60 to 90 minutes of waking.
 */
export const RECHECK_AFTER_MINUTES = 90;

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
 * Observable signals to notice when a number is hard to pick, by energy
 * type. Matched on the type's id or label so renamed presets still match.
 */
const SIGNAL_QUESTIONS: { match: RegExp; questions: string[] }[] = [
  {
    match: /physical|body/i,
    questions: [
      "Am I hungry, shaky, heavy, tense or in pain?",
      "Does standing or moving feel restoring or effortful?",
      "Do I need food, rest, warmth or less stimulation?",
    ],
  },
  {
    match: /social/i,
    questions: [
      "Does the thought of talking to someone feel neutral, effortful or aversive?",
      "Could I manage back-and-forth conversation?",
      "Would messages be easier than calls or meetings?",
    ],
  },
  {
    match: /exec/i,
    questions: [
      "Can I choose between two options?",
      "Can I begin a familiar task?",
      "Can I hold one instruction in mind?",
      "Does the task need to be smaller, visible or structured for me?",
    ],
  },
];

export function getSignalQuestions(type: EnergyTypeConfig): string[] {
  return (
    SIGNAL_QUESTIONS.find(
      ({ match }) => match.test(type.id) || match.test(type.label),
    )?.questions ?? []
  );
}

/**
 * Whether the day plan should offer a recheck: there is a starting pace and
 * nothing since, and either enough time has passed or an activity has been
 * completed (a natural moment to notice what's left).
 */
export function isRecheckDue(
  readings: CapacityReading[],
  completedCount: number,
  now: Date,
): boolean {
  if (readings.length !== 1) return false;
  if (completedCount > 0) return true;
  return now.getTime() >= recheckDueAt(readings[0]).getTime();
}

export function recheckDueAt(start: CapacityReading): Date {
  return new Date(
    new Date(start.at).getTime() + RECHECK_AFTER_MINUTES * 60_000,
  );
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
