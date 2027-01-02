import type { Metadata } from "next";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { Lines, ViewBar } from "@/components/neurodiversity/TraitMap";
import {
  HeaderText,
  ProjectHeader,
  ProjectSubtitle,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";
import { scorableTraits } from "@/lib/neurodiversity/traitMap/myMap";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "My Trait Map as Lines",
  description: "Your own answers on the trait map, highest first.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function LinesPage() {
  return (
    <main>
      <div data-no-print>
        <ProjectHeader>
          <MaxWidthWrapper padding="24px">
            <HeaderText>
              <ProjectSubtitle>Trait Map</ProjectSubtitle>
              <ProjectTitle>See as Lines</ProjectTitle>
              <ProjectTagline>
                Scores side by side, with the highest first. They’re for
                reflection, and can’t diagnose anything.
              </ProjectTagline>
            </HeaderText>
          </MaxWidthWrapper>
        </ProjectHeader>
      </div>
      <MaxWidthWrapper padding="24px">
        <ViewBar current="lines" />
        <Lines groups={scorableTraits(loadTraitMap())} />
      </MaxWidthWrapper>
    </main>
  );
}
