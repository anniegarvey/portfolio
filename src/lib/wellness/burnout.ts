import type {
  BurnoutCheckIn,
  BurnoutZone,
  RecoveryLevels,
  WarningSign,
  WarningSignCategory,
} from "./schema";

export const WARNING_SIGN_CATEGORIES: {
  id: WarningSignCategory;
  label: string;
}[] = [
  { id: "physical", label: "Physical" },
  { id: "emotional", label: "Emotional" },
  { id: "cognitive", label: "Cognitive" },
  { id: "behavioural", label: "Behavioural" },
];

// The starting checklist, from the "Burnout Early Warning System" sheet.
const DEFAULT_SIGN_LABELS: Record<WarningSignCategory, string[]> = {
  physical: [
    "Exhausted even after sleeping",
    "Increased sensory sensitivity",
    "Headaches or tension that won't shift",
    "Getting sick more frequently",
    "Body feels heavy or difficult to move",
    "Eating more or less than usual",
    "Sleep is disrupted or changed",
    "Physical stimming increasing significantly",
  ],
  emotional: [
    "Emotions feel closer to the surface",
    "Small things triggering big reactions",
    "Feeling numb or emotionally flat",
    "Increased RSD episodes",
    "Crying without knowing why",
    "Feeling hopeless or trapped",
    "Irritability out of proportion",
    "Losing interest in things that matter",
  ],
  cognitive: [
    "Brain fog thicker than usual",
    "Executive function noticeably worse",
    "Memory or working memory struggling",
    "Difficulty making small decisions",
    "Words harder to find than usual",
    "Concentration almost impossible",
    "Manageable tasks feel overwhelming",
    "Losing track of time more than usual",
  ],
  behavioural: [
    "Withdrawing from people more",
    "Cancelling plans consistently",
    "Masking feeling unbearable",
    "Avoiding manageable responsibilities",
    "Increased scrolling or escapism",
    "Neglecting basic self-care",
    "Snapping at people you care about",
    "Feeling unable to ask for help",
  ],
};

export const DEFAULT_WARNING_SIGNS: WarningSign[] =
  WARNING_SIGN_CATEGORIES.flatMap(({ id: category }) =>
    DEFAULT_SIGN_LABELS[category].map((label, i) => ({
      id: `default-${category}-${i + 1}`,
      label,
      category,
    })),
  );

// Traffic light from the sheet: under 5 is green, 5 to 10 amber, over 10 red.
export const DEFAULT_AMBER_AT = 5;
export const DEFAULT_RED_AT = 11;

export function createBurnoutCheckIn(
  levels: RecoveryLevels = { daily: [], weekly: [], afterBurnout: [] },
): BurnoutCheckIn {
  return {
    enabled: true,
    signs: DEFAULT_WARNING_SIGNS,
    amberAt: DEFAULT_AMBER_AT,
    redAt: DEFAULT_RED_AT,
    levels,
  };
}

export type RecoveryLevelKey = keyof RecoveryLevels;

export const RECOVERY_LEVELS: {
  key: RecoveryLevelKey;
  number: 1 | 2 | 3;
  title: string;
  summary: string;
  examples: string[];
}[] = [
  {
    key: "daily",
    number: 1,
    title: "Daily recovery",
    summary:
      "Small daily practices, under 10 minutes, that stop depletion building up.",
    examples: [
      "Ten minutes in a quiet, dim room",
      "Headphones on for the commute",
      "Stim freely without masking",
      "Step outside for some fresh air",
      "A favourite comfort drink",
      "Lie under a weighted blanket",
    ],
  },
  {
    key: "weekly",
    number: 2,
    title: "Weekly recovery",
    summary:
      "Longer restorative time that refills deeper reserves. Essential, not optional.",
    examples: [
      "A morning with nothing planned",
      "Time on a special interest",
      "A long walk somewhere green",
      "A day with no social plans",
      "A long bath and a comfort show",
      "Batch-cook so weekday meals are easy",
    ],
  },
  {
    key: "afterBurnout",
    number: 3,
    title: "After burnout",
    summary:
      "Full nervous system rest. This comes before everything else until you're back to baseline.",
    examples: [
      "Cancel everything non-essential",
      "Take time off work or study",
      "Safe foods and easy meals only",
      "Keep lights low and noise down",
      "Ask someone to handle the admin",
      "Sleep as much as my body needs",
    ],
  },
];

export function getBurnoutZone(
  tickedCount: number,
  { amberAt, redAt }: Pick<BurnoutCheckIn, "amberAt" | "redAt">,
): BurnoutZone {
  if (tickedCount >= redAt) return "red";
  if (tickedCount >= amberAt) return "amber";
  return "green";
}

export const ZONE_GUIDANCE: Record<
  BurnoutZone,
  { label: string; advice: string; level: RecoveryLevelKey }
> = {
  green: {
    label: "Green: you're okay",
    advice: "Energy feels sustainable. Keep up your daily recovery.",
    level: "daily",
  },
  amber: {
    label: "Amber: warning zone",
    advice:
      "Burnout may be building. Start your weekly recovery now, cut back on commitments, and tell someone.",
    level: "weekly",
  },
  red: {
    label: "Red: burnout territory",
    advice:
      "Time for your full burnout response. Cancel what isn't essential and put rest first.",
    level: "afterBurnout",
  },
};
