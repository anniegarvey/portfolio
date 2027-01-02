import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import {
  HeaderText,
  ProjectHeader,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { relatedTraits } from "@/lib/neurodiversity/traitMap/explore";
import {
  type TraitMap,
  traitDetails,
} from "@/lib/neurodiversity/traitMap/load";
import { scorableTraits } from "@/lib/neurodiversity/traitMap/myMap";
import type { Trait } from "@/lib/neurodiversity/traitMap/schema";
import { TraitBody } from "./TraitBody";
import { TraitScore } from "./TraitScore";

export function TraitPage({ trait, map }: { trait: Trait; map: TraitMap }) {
  const scorable = scorableTraits(map)
    .flatMap(({ traits }) => traits)
    .find(({ id }) => id === trait.id);
  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <BackLink href="/neurodiversity/trait-map/all">
            <ArrowLeft aria-hidden="true" size={18} />
            All traits
          </BackLink>
          <HeaderText>
            <ProjectTitle>{trait.name}</ProjectTitle>
            <ProjectTagline>{trait.subtitle}</ProjectTagline>
            {scorable && <JumpLink href="#score">Score this trait</JumpLink>}
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <TraitBody
          details={traitDetails(map, trait)}
          related={relatedTraits(map, trait.id)}
          scoring={scorable && <TraitScore trait={scorable} />}
        />
      </MaxWidthWrapper>
    </main>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const JumpLink = styled.a`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--color-primary-300);
  text-decoration: underline;
  text-underline-offset: 0.2em;

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: var(--radius-sm);
  }
`;

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin-bottom: 12px;
  font-size: 0.95rem;
  color: var(--color-primary-300);

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;
