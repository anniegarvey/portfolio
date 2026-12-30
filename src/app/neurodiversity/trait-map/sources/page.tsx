import type { Metadata } from "next";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { SourceList, ViewLinks } from "@/components/neurodiversity/TraitMap";
import {
  HeaderText,
  ProjectHeader,
  ProjectSubtitle,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";
import { groupSources } from "@/lib/neurodiversity/traitMap/sources";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Trait Map Sources",
  description: "Every source behind the trait map.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function SourcesPage() {
  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <HeaderText>
            <ProjectSubtitle>Trait Map</ProjectSubtitle>
            <ProjectTitle>Sources</ProjectTitle>
            <ProjectTagline>
              The research, guidance and personal accounts that the traits are
              based on.
            </ProjectTagline>
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <ViewLinks current="sources" />
        <SourceList groups={groupSources(loadTraitMap())} />
      </MaxWidthWrapper>
    </main>
  );
}
