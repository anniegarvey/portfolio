import type { Metadata } from "next";
import { DriveAutoSync } from "@/components/energy-planner/DriveBackup";
import { EnergyPlanner } from "@/components/energy-planner/EnergyPlanner";
import { PlannerVisitPing } from "@/components/energy-planner/PlannerVisitPing";
import { EnergyPlannerProvider } from "@/lib/energy-planner/context";
import { WellnessProvider } from "@/lib/wellness/context";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Energy Planner",
};

export default function EnergyPlannerPage() {
  return (
    <EnergyPlannerProvider>
      <WellnessProvider>
        <EnergyPlanner />
        <DriveAutoSync />
        <PlannerVisitPing />
      </WellnessProvider>
    </EnergyPlannerProvider>
  );
}
