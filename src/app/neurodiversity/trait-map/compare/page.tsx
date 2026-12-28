import type { Metadata } from "next";
import { styled } from "next-yak";
import { CompareView, ViewLinks } from "@/components/neurodiversity/TraitMap";
import {
  HeaderText,
  ProjectHeader,
  ProjectSubtitle,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { compareNeurotypes } from "@/lib/neurodiversity/traitMap/compare";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Compare ADHD and Autism",
  description: "Traits linked with ADHD, autism or both.",
  // Unlisted until launch
  robots: { index: false, follow: false },
};

export default function ComparePage() {
  const groups = compareNeurotypes(loadTraitMap(), ["adhd", "autism"]);
  return (
    <main>
      <ProjectHeader>
        <Wide>
          <HeaderText>
            <ProjectSubtitle>Trait Map</ProjectSubtitle>
            <ProjectTitle>ADHD and Autism</ProjectTitle>
            <ProjectTagline>
              Traits linked with one or both, and how they connect. It’s for
              reflection, and can’t diagnose anything.
            </ProjectTagline>
          </HeaderText>
        </Wide>
      </ProjectHeader>
      <Wide>
        <ViewLinks current="compare" />
        <CompareView groups={groups} names={["ADHD", "Autism"]} />
      </Wide>
    </main>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

/* Three columns and the side panel need more than the usual page width */
const Wide = styled.div`
  max-width: 1200px;
  margin-inline: auto;
  padding-inline: 24px;
`;
