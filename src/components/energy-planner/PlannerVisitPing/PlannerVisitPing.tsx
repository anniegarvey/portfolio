"use client";

import { usePlannerVisitPing } from "@/hooks/usePlannerVisitPing";

/** Counts the visit from the client, so the planner's page can stay a Server Component. */
export const PlannerVisitPing = () => {
  usePlannerVisitPing();
  return null;
};
