import type { Metadata } from "next";
import { Constellation } from "@/components/neurodiversity/TraitMap";
import { constellation } from "@/lib/neurodiversity/traitMap/constellation";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Trait Map",
  description: "Neurodivergent traits, and how they overlap.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function TraitMapPage() {
  return <Constellation groups={constellation(loadTraitMap())} />;
}
