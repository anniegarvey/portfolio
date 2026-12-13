// The welcome screens show once, to someone with nothing in the planner yet.
// About links to /energy-planner?intro to watch them again.

export const INTRO_SEEN_KEY = "energy-planner-intro-seen";
export const INTRO_REPLAY_PARAM = "intro";

export function shouldShowIntro({
  seen,
  replay,
  activityCount,
  readingCount,
}: {
  seen: boolean;
  replay: boolean;
  activityCount: number;
  readingCount: number;
}): boolean {
  if (replay) return true;
  return !seen && activityCount === 0 && readingCount === 0;
}
