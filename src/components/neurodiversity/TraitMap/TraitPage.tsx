import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import type { ReactNode } from "react";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import {
  HeaderText,
  ProjectHeader,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { QUERIES } from "@/lib/constants";
import {
  EVIDENCE_LEVELS,
  relatedTraits,
} from "@/lib/neurodiversity/traitMap/explore";
import {
  citedSources,
  type TraitMap,
} from "@/lib/neurodiversity/traitMap/load";
import type { Source, Trait } from "@/lib/neurodiversity/traitMap/schema";
import { Prose } from "../DocParts";
import { RelatedTraits } from "./RelatedTraits";
import { SourceLink } from "./SourceLink";
import { EvidenceTag } from "./Tags";

const USED_BY = {
  diagnostic: "in diagnosis",
  research: "in research",
  clinical: "by clinicians",
  community: "in the community",
};

const SCALE_STEPS = [
  { level: "low", label: "Not much" },
  { level: "mid", label: "Somewhat" },
  { level: "high", label: "A lot" },
] as const;

export function TraitPage({ trait, map }: { trait: Trait; map: TraitMap }) {
  const related = relatedTraits(map, trait.id);
  const cited = [...new Set(citedSources(trait))].flatMap((id) =>
    map.sources.filter((source) => source.id === id),
  );
  const refs = (ids: string[]) => <Refs cited={cited} ids={ids} />;
  const otherExamples = trait.examples.filter(({ level }) => !level);

  return (
    <main>
      <ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <BackLink href="/neurodiversity/trait-map">
            <ArrowLeft aria-hidden="true" size={18} />
            All traits
          </BackLink>
          <HeaderText>
            <ProjectTitle>{trait.name}</ProjectTitle>
            <ProjectTagline>{trait.subtitle}</ProjectTagline>
          </HeaderText>
        </MaxWidthWrapper>
      </ProjectHeader>
      <MaxWidthWrapper padding="24px">
        <Body>
          <Status trait={trait} />
          <section aria-label="About">
            {trait.description.split(/\n{2,}/).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <Names refs={refs} trait={trait} />
          </section>

          {trait.neurotypes.length > 0 && (
            <Section title="Linked with so far">
              <Neurotypes map={map} refs={refs} trait={trait} />
            </Section>
          )}

          {trait.scale && (
            <Section title="How much it can apply">
              <p>
                It varies between people, and for one person over time.
                {refs(trait.scale.sources)}
              </p>
              <Steps>
                {SCALE_STEPS.map(({ level, label }) => (
                  <li data-level={level} key={level}>
                    <strong>{label}</strong>
                    <p>{trait.scale?.[level]}</p>
                    {trait.examples
                      .filter((example) => example.level === level)
                      .map((example) => (
                        <StepExample key={example.text}>
                          For example: {example.text}
                          {refs(example.source ? [example.source] : [])}
                        </StepExample>
                      ))}
                  </li>
                ))}
              </Steps>
            </Section>
          )}

          {otherExamples.length > 0 && (
            <Section title="More examples">
              <p>
                Nobody needs to relate to all of these. They’re made up to show
                how much it can vary, unless they cite a source.
              </p>
              <ul>
                {otherExamples.map(({ text, source }) => (
                  <li key={text}>
                    {text}
                    {refs(source ? [source] : [])}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {trait.can_help.length + trait.can_be_hard.length > 0 && (
            <Effects>
              <Section title="How it can help">
                <EffectList effects={trait.can_help} refs={refs} />
              </Section>
              <Section title="How it can be hard">
                <EffectList effects={trait.can_be_hard} refs={refs} />
              </Section>
            </Effects>
          )}

          {trait.strategies.length > 0 && (
            <Section title="Strategies that can help">
              <EffectList effects={trait.strategies} refs={refs} />
              <Small>
                Prescription medication isn’t covered here, and nor is anything
                that may be illegal.
              </Small>
            </Section>
          )}

          {related.length > 0 && (
            <Section title="Related traits">
              <RelatedTraits related={related} />
            </Section>
          )}

          {cited.length > 0 && (
            <Section title="Sources">
              <ol>
                {cited.map((source) => (
                  <li id={`source-${source.id}`} key={source.id}>
                    <SourceLink source={source} />
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </Body>
      </MaxWidthWrapper>
    </main>
  );
}

type RenderRefs = (ids: string[]) => ReactNode;

function Status({ trait }: { trait: Trait }) {
  if (trait.status === "draft") {
    return (
      <DraftNote>
        <strong>This is a draft.</strong> It hasn’t been checked against sources
        yet, so parts of it may be wrong.
      </DraftNote>
    );
  }
  return (
    trait.last_reviewed && (
      <Small>
        Last reviewed{" "}
        {new Date(trait.last_reviewed).toLocaleDateString("en-GB", {
          dateStyle: "long",
          timeZone: "UTC",
        })}
      </Small>
    )
  );
}

function Names({ trait, refs }: { trait: Trait; refs: RenderRefs }) {
  if (trait.names.length === 0) return null;
  return (
    <>
      <p>
        <strong>Also called:</strong>
      </p>
      <ul>
        {trait.names.map(({ term, used_by, note, sources }) => (
          <li key={term}>
            {term}
            {used_by && ` (used ${USED_BY[used_by]})`}
            {refs(sources)}
            {note && <Small>{note}</Small>}
          </li>
        ))}
      </ul>
    </>
  );
}

function Neurotypes({
  trait,
  map,
  refs,
}: {
  trait: Trait;
  map: TraitMap;
  refs: RenderRefs;
}) {
  return (
    <>
      <ul>
        {trait.neurotypes.map(({ id, evidence, criteria, note, sources }) => (
          <li key={id}>
            <strong>{map.neurotypes.find((n) => n.id === id)?.name}</strong>{" "}
            <EvidenceTag evidence={evidence} />
            <br />
            {EVIDENCE_LEVELS[evidence].hint}
            {criteria.length > 0 && ` (${criteria.join(", ")})`}
            {refs(sources)}
            {note && <Small>{note}</Small>}
          </li>
        ))}
      </ul>
      <Small>
        If a neurotype isn’t listed, it hasn’t been looked at yet. It doesn’t
        mean there’s no link.
      </Small>
    </>
  );
}

function EffectList({
  effects,
  refs,
}: {
  effects: Trait["strategies"];
  refs: RenderRefs;
}) {
  if (effects.length === 0) return <p>Nothing listed so far.</p>;
  return (
    <ul>
      {effects.map(({ text, when, caveat, sources }) => (
        <li key={text}>
          {text}
          {refs(sources)}
          {when && <Small>When {when}</Small>}
          {caveat && <Small>{caveat}</Small>}
        </li>
      ))}
    </ul>
  );
}

function Refs({ ids, cited }: { ids: string[]; cited: Source[] }) {
  return ids.map((id) => {
    const number = cited.findIndex((source) => source.id === id) + 1;
    return (
      <Ref aria-label={`Source ${number}`} href={`#source-${id}`} key={id}>
        [{number}]
      </Ref>
    );
  });
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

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
    outline: 2px solid var(--color-primary-300);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;

const Body = styled(Prose)`
  display: flex;
  flex-direction: column;
  gap: 40px;
  max-width: 70ch;
  padding-block: 32px 64px;

  h2 {
    margin-bottom: 0.75rem;
    font-size: 1.4rem;
  }

  section > :last-child {
    margin-bottom: 0;
  }

  ol {
    padding-left: 1.5em;
  }
`;

const DraftNote = styled.div`
  padding: 14px 18px;
  border-radius: 10px;
  font-size: 0.95rem;
  background: light-dark(var(--color-orange-100), var(--color-orange-950));
`;

const Small = styled.span`
  display: block;
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

/* A line that gets thicker as the trait applies more. */
const Steps = styled.ul`
  && {
    padding: 0;
    list-style: none;
  }

  li {
    margin: 0;
    padding: 4px 0 20px 20px;
    border-left: 2px solid light-dark(var(--color-primary-500), var(--color-primary-400));
  }

  li[data-level="mid"] {
    border-left-width: 6px;
    padding-left: 16px;
  }

  li[data-level="high"] {
    border-left-width: 12px;
    padding-left: 10px;
    padding-bottom: 4px;
  }

  p {
    margin: 0;
  }
`;

const StepExample = styled.span`
  display: block;
  margin-top: 4px;
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Effects = styled.div`
  display: grid;
  gap: 40px;

  @media (${QUERIES.TABLET_UP}) {
    grid-template-columns: 1fr 1fr;
  }
`;

const Ref = styled.a`
  margin-left: 3px;
  font-size: 0.8em;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
`;
