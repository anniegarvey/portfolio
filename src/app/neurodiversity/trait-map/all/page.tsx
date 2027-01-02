import type { Metadata } from "next";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import {
  HealthNote,
  TraitBrowser,
  ViewLinks,
} from "@/components/neurodiversity/TraitMap";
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
  title: "All Traits",
  description: "Every trait on the trait map, to search and filter.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function AllTraitsPage() {
  const map = loadTraitMap();
  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <HeaderText>
            <ProjectSubtitle>Trait Map</ProjectSubtitle>
            <ProjectTitle>All Traits</ProjectTitle>
            <ProjectTagline>
              Experiences that many neurodivergent people share, and how they
              overlap. It’s for reflection, and can’t diagnose anything.{" "}
              <HealthNote />
            </ProjectTagline>
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <ViewLinks current="all" />
        <TraitBrowser groups={groupTraits(map)} neurotypes={map.neurotypes} />
      </MaxWidthWrapper>
    </main>
  );
}
