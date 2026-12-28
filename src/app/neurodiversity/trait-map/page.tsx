import type { Metadata } from "next";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { TraitBrowser, ViewLinks } from "@/components/neurodiversity/TraitMap";
import {
  HeaderText,
  ProjectHeader,
  ProjectSubtitle,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { groupTraits } from "@/lib/neurodiversity/traitMap/explore";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Trait Map",
  description: "Neurodivergent traits, and how they overlap.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function TraitMapPage() {
  const map = loadTraitMap();
  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <HeaderText>
            <ProjectSubtitle>Neurodiversity</ProjectSubtitle>
            <ProjectTitle>Trait Map</ProjectTitle>
            <ProjectTagline>
              Experiences that many neurodivergent people share, and how they
              overlap. It’s for reflection, and can’t diagnose anything.
            </ProjectTagline>
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <ViewLinks current="explore" />
        <TraitBrowser groups={groupTraits(map)} neurotypes={map.neurotypes} />
      </MaxWidthWrapper>
    </main>
  );
}
