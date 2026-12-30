// One tip a visit, in the energy check-in dialog. The first visit has the
// welcome screens instead, so tips start on the second day the planner is
// opened. Visits are counted once a day (see installTip.ts).

export const TIPS_KEY = "energy-planner-tips";
const TIP_HIDDEN_ON_KEY = "energy-planner-tip-hidden-on";

export const TIPS_FROM_VISIT = 2;

/** The id of the setting for how finished activities look, for links to it. */
export const FINISHED_LOOK_ANCHOR = "finished-look";

export interface Tip {
  id: string;
  text: string;
  cta?: { label: string; href: string };
}

export const TIPS: Tip[] = [
  {
    id: "rate-honestly",
    text: "Low energy readings are fine. A recheck later in the day shows how it's really going, and the plan follows.",
    cta: { label: "How a day works", href: "/energy-planner/about/day" },
  },
  {
    id: "first-step",
    text: "Activities that keep getting put off can have a tiny first step, shown right on the card.",
    cta: {
      label: "Hard-to-start tasks",
      href: "/energy-planner/about/hard-to-start",
    },
  },
  {
    id: "jot",
    text: "Jot ideas in the box at the top of the plan. They wait on the ideas shelf until you drag them into a zone.",
    cta: {
      label: "Ideas, repeats and trends",
      href: "/energy-planner/about/ideas-repeats-trends",
    },
  },
  {
    id: "finished-look",
    text: 'Finished activities can grow a flower, soak in colour or just be crossed out. Pick one under "When you finish an activity" in settings.',
    cta: {
      label: "Choose an effect",
      href: `/energy-planner/settings#${FINISHED_LOOK_ANCHOR}`,
    },
  },
  {
    id: "helpers",
    text: "Helpers like music or coffee can go on activities. Ones that share a helper can go back to back, to make switching easier.",
    cta: {
      label: "About helpers",
      href: "/energy-planner/about/hard-to-start",
    },
  },
  {
    id: "zones",
    text: 'Give your zones descriptions, like "Clearest head", as a hint for when things are easiest.',
    cta: { label: "Edit zones", href: "/energy-planner/settings" },
  },
  {
    id: "burnout",
    text: "There's an optional burnout check-in alongside the wellness check, with early warning signs to tick.",
    cta: { label: "Set it up", href: "/energy-planner/settings" },
  },
  {
    id: "backup",
    text: "Using more than one device, or worried about losing your data? Back up to your own Google Drive.",
    cta: { label: "Set up backup", href: "/energy-planner/settings" },
  },
  {
    id: "points",
    text: "Finishing activities and checking in earn points to spend in small games. Easing off earns a little too.",
    cta: { label: "Points and games", href: "/energy-planner/about/points" },
  },
];

/** The tip for this visit, moving on one each day the planner is opened. */
export function tipForVisit(visitCount: number, offset = 0): Tip | null {
  if (visitCount < TIPS_FROM_VISIT) return null;
  const index = (visitCount - TIPS_FROM_VISIT + offset) % TIPS.length;
  return TIPS[index];
}

export function isTipHiddenToday(today: string): boolean {
  return localStorage.getItem(TIP_HIDDEN_ON_KEY) === today;
}

export function hideTipToday(today: string): void {
  localStorage.setItem(TIP_HIDDEN_ON_KEY, today);
}
