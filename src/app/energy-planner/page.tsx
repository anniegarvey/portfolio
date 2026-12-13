"use client";

import { EnergyPlanner } from "@/components/energy-planner/EnergyPlanner";
import { usePlannerVisitPing } from "@/hooks/usePlannerVisitPing";
import { EnergyPlannerProvider } from "@/lib/energy-planner/context";
import { WellnessProvider } from "@/lib/wellness/context";

export default function EnergyPlannerPage() {
  usePlannerVisitPing();

  return (
    <EnergyPlannerProvider>
      <WellnessProvider>
        <EnergyPlanner />
      </WellnessProvider>
    </EnergyPlannerProvider>
  );
}
