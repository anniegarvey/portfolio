import type { Metadata } from "next";
import { Constellation } from "@/components/neurodiversity/TraitMap";
import { constellation } from "@/lib/neurodiversity/traitMap/constellation";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "My Constellation",
  description: "Your own answers on the trait map, drawn as stars.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function ConstellationPage() {
  return <Constellation groups={constellation(loadTraitMap())} />;
}
