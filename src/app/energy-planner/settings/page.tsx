import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { styled } from "next-yak";
import { PlannerSettings } from "@/components/energy-planner/PlannerSettings";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { EnergyPlannerProvider } from "@/lib/energy-planner/context";
import { WellnessProvider } from "@/lib/wellness/context";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Settings · Energy Planner",
};

export default function PlannerSettingsPage() {
  return (
    <EnergyPlannerProvider>
      <WellnessProvider>
        <MaxWidthWrapper as="main">
          <BackLink href="/energy-planner">
            <ArrowLeft aria-hidden="true" size={18} />
            Energy Planner
          </BackLink>
          <PageHeader>
            <PageTitle>Settings</PageTitle>
          </PageHeader>
          <PlannerSettings />
        </MaxWidthWrapper>
      </WellnessProvider>
    </EnergyPlannerProvider>
  );
}

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-sm);
  color: light-dark(var(--color-primary-700), var(--color-primary-400));
  text-decoration: none;
  margin-top: 24px;
  transition: color 0.2s;

  &:hover {
    color: light-dark(var(--color-primary-500), var(--color-primary-200));
  }
`;
