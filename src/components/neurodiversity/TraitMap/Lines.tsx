"use client";

import Link from "next/link";
import { styled } from "next-yak";
import {
  describeAnswer,
  type Effect,
  SCORES,
  type ScorableGroup,
  type ScorableTrait,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { DraftsToggle } from "./DraftsToggle";
import { EffectKey, EffectMark } from "./EffectMark";
import { PaperHeading, PrintButton } from "./Paper";
import { DraftTag } from "./Tags";
import { useMyMap } from "./useMyMap";
import { useShownGroups } from "./useShowDrafts";

const MY_MAP = "/neurodiversity/trait-map/my-map";

/** A visitor's scores as lines, with the highest first in each domain. */
export function Lines({ groups }: { groups: ScorableGroup[] }) {
  const { map } = useMyMap();
  const { shown, draftCount } = useShownGroups(groups);
  const answers = map?.answers ?? {};

  const scored = shown
    .map(({ traits, ...group }) => ({ ...group, rows: rows(traits, answers) }))
    .filter((group) => group.rows.length > 0);
  const traits = shown.flatMap((group) => group.traits);
  const notSure = traits.filter(({ id }) => answers[id]?.answer === "not-sure");
  const unanswered = traits.filter(({ id }) => !answers[id]).length;

  if (!map) {
    return (
      <Page>
        <p>
          Your saved map can’t be read, so there’s nothing to show here.{" "}
          <Link href={MY_MAP}>Go to My map</Link>
        </p>
      </Page>
    );
  }

  return (
    <Page>
      <PaperHeading>
        Each line is a trait, longer and thicker the more it applies to me.
      </PaperHeading>
      <Intro data-no-print>
        <p>
          A longer, thicker line means that a trait applies to you more. It
          isn’t better or worse. The highest scores come first.
        </p>
        <p>
          <Link href={MY_MAP}>Change your answers</Link> or{" "}
          <Link href={`${MY_MAP}/constellation`}>
            see them as a constellation
          </Link>
          .
        </p>
        {scored.length > 0 && <PrintButton />}
      </Intro>
      <div data-no-print>
        <DraftsToggle count={draftCount} />
      </div>
      {scored.length > 0 && (
        <Key>
          <EffectKey />
        </Key>
      )}
      <Groups>
        {scored.map((group) => (
          <section aria-labelledby={`lines-${group.id}`} key={group.id}>
            <h2 id={`lines-${group.id}`}>{group.name}</h2>
            <ul>
              {group.rows.map(({ trait, score, answer }) => (
                <Row key={trait.id}>
                  <span>
                    <Link href={`/neurodiversity/trait-map/${trait.id}`}>
                      {trait.name}
                    </Link>{" "}
                    {trait.status === "draft" && <DraftTag />}
                  </span>
                  <ScoreLine
                    effect={answer.effect}
                    label={describeAnswer(answer)}
                    score={score}
                  />
                </Row>
              ))}
            </ul>
          </section>
        ))}
      </Groups>
      <Rest>
        {notSure.length > 0 && (
          <p>Not sure: {notSure.map(({ name }) => name).join(", ")}.</p>
        )}
        {unanswered > 0 && (
          <p>
            {unanswered === 1 ? "1 trait isn’t" : `${unanswered} traits aren’t`}{" "}
            answered yet.
          </p>
        )}
      </Rest>
    </Page>
  );
}

/** The traits with a score, highest first and then in the order they came. */
function rows(traits: ScorableTrait[], answers: Record<string, TraitAnswer>) {
  return traits
    .flatMap((trait) => {
      const answer = answers[trait.id];
      return typeof answer?.answer === "number"
        ? { trait, answer, score: answer.answer }
        : [];
    })
    .sort((a, b) => b.score - a.score);
}

const STEP = 44;
const START = 10;
const MIDDLE = 10;

/** The thickening line from the scoring page, as far as the score. */
function ScoreLine({
  score,
  effect,
  label,
}: {
  score: number;
  effect?: Effect;
  label: string;
}) {
  const end = START + score * STEP;
  const half = 1 + score * 1.4;
  return (
    <svg aria-label={label} role="img" viewBox="0 0 196 20">
      {SCORES.map((step) => (
        <Dot cx={START + step * STEP} cy={MIDDLE} key={step} r={1.8} />
      ))}
      <Thickening
        d={`M${START} ${MIDDLE - 1}L${end} ${MIDDLE - half}v${2 * half}L${START} ${MIDDLE + 1}z`}
      />
      <Dot cx={end} cy={MIDDLE} r={3.4} />
      <g transform={`translate(${end} ${MIDDLE})`}>
        <EffectMark effect={effect} r={7} />
      </g>
    </svg>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding-block: 32px 64px;

  @media print {
    gap: 16px;
    padding-block: 0;
  }

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const Intro = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  max-width: 65ch;
`;

const Key = styled.div`
  font-size: 0.95rem;

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 24px;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

const Groups = styled.div`
  columns: 2 400px;
  column-gap: 56px;

  @media print {
    columns: 2;
    column-gap: 40px;
    font-size: 0.85rem;
  }

  section {
    break-inside: avoid;
    padding-bottom: 28px;
  }

  h2 {
    margin-bottom: 4px;
    font-size: 1.25rem;
    line-height: 1.3;
  }

  ul {
    padding: 0;
    list-style: none;
  }
`;

const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  min-height: 40px;
  padding-block: 5px;
  line-height: 1.35;

  @media print {
    min-height: 30px;
    padding-block: 3px;
  }

  a {
    color: inherit;
    text-decoration-color: light-dark(var(--color-grey-400), var(--color-grey-600));
  }

  a:hover {
    text-decoration-color: currentcolor;
  }
`;

const Dot = styled.circle`
  fill: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Thickening = styled.path`
  fill: light-dark(var(--color-primary-600), var(--color-primary-400));
`;

const Rest = styled.div`
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;
