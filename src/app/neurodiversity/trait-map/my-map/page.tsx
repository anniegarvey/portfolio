import type { Metadata } from "next";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { MyMap, ViewLinks } from "@/components/neurodiversity/TraitMap";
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
  title: "My Trait Map",
  description: "Score each trait for yourself. Your answers stay with you.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function MyMapPage() {
  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <HeaderText>
            <ProjectSubtitle>Trait Map</ProjectSubtitle>
            <ProjectTitle>My Map</ProjectTitle>
            <ProjectTagline>
              A picture of how your mind works, not which label fits. It’s for
              reflection, and can’t diagnose anything.
            </ProjectTagline>
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <ViewLinks current="my-map" />
        <MyMap groups={scorableTraits(loadTraitMap())} />
      </MaxWidthWrapper>
    </main>
  );
}
