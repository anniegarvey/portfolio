"use client";

import { DriveAutoSync } from "@/components/energy-planner/DriveBackup";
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
        <DriveAutoSync />
      </WellnessProvider>
    </EnergyPlannerProvider>
  );
}
