/**
 * What each Energy Planner action earns, before the restart multiplier.
 * The header's points toggletip lists these, so changing a number here
 * changes what it tells people too.
 */
export const POINTS_FOR = {
  /** Plus the activity's energy cost. */
  finishingActivity: 3,
  addingActivity: 5,
  planningActivity: 3,
  checkingEnergy: 3,
  wellnessCheck: 5,
  /** Choosing to skip or move today's activity is a kind act when recovering
   * from burnout, so it earns a small reward. */
  easingOff: 1,
} as const;

/** The ways to earn points, in the order the toggletip lists them. */
export const EARNING_RULES: { action: string; points: string }[] = [
  {
    action: "Finish an activity",
    points: `${POINTS_FOR.finishingActivity} + its energy`,
  },
  { action: "Add a new activity", points: String(POINTS_FOR.addingActivity) },
  {
    action: "Plan an activity into your day",
    points: String(POINTS_FOR.planningActivity),
  },
  {
    action: "Set or recheck your energy",
    points: String(POINTS_FOR.checkingEnergy),
  },
  {
    action: "Do a wellness check",
    points: String(POINTS_FOR.wellnessCheck),
  },
  {
    action: "Ease off by moving one of today's activities",
    points: String(POINTS_FOR.easingOff),
  },
];
