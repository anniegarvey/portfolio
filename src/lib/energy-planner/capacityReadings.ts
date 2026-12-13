import type {
  CapacityReading,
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
  description: string;
  questions: string[];
}[] = [
  {
    match: /physical|body/i,
    icon: "activity",
    description:
      "Moving, chores, travel and being on your feet. Runs low with pain, poor sleep, hunger or illness.",
    questions: [
      "Am I hungry, shaky, heavy, tense or in pain?",
      "Does standing or moving feel restoring or effortful?",
      "Do I need food, rest, warmth or less stimulation?",
    ],
  },
  {
    match: /social/i,
    icon: "users",
    description:
      "Talking, meetings and being around people. Runs low after lots of conversation, masking or busy places.",
    questions: [
      "Does the thought of talking to someone feel neutral, effortful or aversive?",
      "Could I manage back-and-forth conversation?",
      "Would messages be easier than calls or meetings?",
    ],
  },
  {
    match: /exec/i,
    icon: "brain",
    description:
      "Planning, deciding, starting and switching tasks. Runs low after lots of small decisions, interruptions or juggling.",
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

/** What the type covers: its own description once edited, else its preset's. */
export function getEnergyTypeDescription(type: EnergyTypeConfig): string {
  return type.description ?? presetFor(type)?.description ?? "";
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
