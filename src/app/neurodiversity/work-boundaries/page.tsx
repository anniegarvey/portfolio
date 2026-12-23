import type { Metadata } from "next";
import { WorkBoundaries } from "@/components/neurodiversity/WorkBoundaries";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Work Boundaries",
  description:
    "What helps me work well as an autistic person with ADHD, and why.",
};

export default function WorkBoundariesPage() {
  return <WorkBoundaries />;
}
