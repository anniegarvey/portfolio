import type { Metadata } from "next";
import { DriftPage } from "@/components/drift/DriftPage";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Drift",
};

export default function DriftRoute() {
  return <DriftPage />;
}
