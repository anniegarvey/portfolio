"use client";

import { ArrowLeft, Minus, Plus, X } from "lucide-react";
import NextLink from "next/link";
import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import type {
  ConstellationGroup,
  ConstellationTrait,
} from "@/lib/neurodiversity/traitMap/constellation";
import {
  groupCorners,
  zoomView,
} from "@/lib/neurodiversity/traitMap/constellation";
import {
  describeAnswer,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { DraftsToggle } from "./DraftsToggle";
import { EffectKey } from "./EffectMark";
import { PaperHeading, PrintIconButton } from "./Paper";
import { ScorePicker } from "./ScorePicker";
import { PaperSky, Sky } from "./Sky";
import { DraftTag } from "./Tags";
import { useMyMap } from "./useMyMap";
import { useShownGroups } from "./useShowDrafts";
import { useSkyView } from "./useSkyView";

const MY_MAP = "/neurodiversity/trait-map/my-map";

/** A visitor's answers as stars, each trait always in the same place. */
export function Constellation({ groups }: { groups: ConstellationGroup[] }) {
  const { map, failed, answer } = useMyMap();
  const [selectedId, setSelectedId] = useState("");
  // Only move focus to the panel when the button that opened it has gone
  const [focusPanel, setFocusPanel] = useState(false);
  const skyRef = useRef<SVGSVGElement>(null);

  const answers = map?.answers ?? {};
  const { shown, draftCount } = useShownGroups(groups);
  const traits = shown.flatMap((group) => group.traits);
  // Hiding drafts can take the selected trait away
  const selected = traits.find(({ id }) => id === selectedId);

  const sky = useSkyView(shown.flatMap(groupCorners), skyRef);

  const goTo = (id: string, focus: boolean) => {
    setSelectedId(id);
    setFocusPanel(focus);
    const trait = traits.find((item) => item.id === id);
    if (trait) sky.showClosely(trait.place);
  };

  return (
    <Page>
      <Paper>
        <PaperHeading>
          Each star is a trait, bigger the more it applies to me, and lines join
          related traits that are both strong.
        </PaperHeading>
        <EffectKey />
        <PaperSky answers={answers} groups={shown} />
      </Paper>
      <Bar data-no-print>
        <BackLink href={MY_MAP}>
          <ArrowLeft aria-hidden="true" size={18} />
          My map
        </BackLink>
        <h1>My constellation</h1>
        <BackLink href={`${MY_MAP}/lines`}>See as lines</BackLink>
        <PrintIconButton />
        <Find
          aria-label="Find a trait"
          onChange={(event) => goTo(event.target.value, false)}
          value={selected?.id ?? ""}
        >
          <option value="">Find a trait…</option>
          {shown.map((group) => (
            <optgroup key={group.id} label={group.name}>
              {group.traits.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </optgroup>
          ))}
        </Find>
      </Bar>
      <Area data-no-print>
        <Sky
          answers={answers}
          groups={shown}
          onGroup={(group) => sky.show(groupCorners(group))}
          onSelect={(id) => {
            setSelectedId(id);
            setFocusPanel(false);
            const trait = traits.find((item) => item.id === id);
            if (trait) sky.keepClear(trait.place);
          }}
          onShowEverything={sky.showEverything}
          onView={sky.change}
          ref={skyRef}
          selectedId={selected?.id ?? ""}
          size={sky.size}
          view={sky.view}
        />
        <Key draftCount={draftCount} />
        <ZoomButtons>
          <Button
            aria-label="Zoom in"
            intent="secondary"
            onClick={() => sky.change((now, size) => zoomView(now, 1.4, size))}
            size="icon"
          >
            <Plus aria-hidden="true" size={20} />
          </Button>
          <Button
            aria-label="Zoom out"
            intent="secondary"
            onClick={() =>
              sky.change((now, size) => zoomView(now, 1 / 1.4, size))
            }
            size="icon"
          >
            <Minus aria-hidden="true" size={20} />
          </Button>
          <Button
            aria-label="Show everything"
            intent="secondary"
            onClick={() => {
              setSelectedId("");
              sky.showEverything();
            }}
            size="icon"
          >
            All
          </Button>
        </ZoomButtons>
        <Unseen role="status">
          {selected &&
            `${selected.name}. ${describeAnswer(answers[selected.id])}`}
        </Unseen>
        <Panel>
          {selected && map ? (
            <Details
              answer={answers[selected.id]}
              failed={failed}
              focusFirst={focusPanel}
              key={selected.id}
              onAnswer={(next) => answer(selected.id, next)}
              onClose={() => {
                setSelectedId("");
                skyRef.current?.focus({ preventScroll: true });
              }}
              onRelated={(id) => goTo(id, true)}
              related={selected.related.flatMap(({ id, relation }) =>
                traits
                  .filter((trait) => trait.id === id)
                  .map(({ name }) => ({ id, name, relation })),
              )}
              trait={selected}
            />
          ) : (
            <Prompt answered={Object.keys(answers).length} isLost={!map} />
          )}
        </Panel>
      </Area>
    </Page>
  );
}

function Prompt({ answered, isLost }: { answered: number; isLost: boolean }) {
  if (!isLost && answered > 0) return null;
  return (
    <Card>
      <p>
        {isLost
          ? "Your saved map can’t be read, so there’s nothing to show here."
          : "Each circle is a trait you haven’t scored yet. Choose one to score it and it’ll light up, or score them as a list."}{" "}
        <NextLink href={MY_MAP}>Go to My map</NextLink>
      </p>
    </Card>
  );
}

function Details({
  trait,
  answer,
  related,
  failed,
  focusFirst,
  onAnswer,
  onClose,
  onRelated,
}: {
  trait: ConstellationTrait;
  answer: TraitAnswer | undefined;
  related: { id: string; name: string; relation: string }[];
  failed: boolean;
  focusFirst: boolean;
  onAnswer: (answer: TraitAnswer) => void;
  onClose: () => void;
  onRelated: (id: string) => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusFirst) headingRef.current?.focus({ preventScroll: true });
  }, [focusFirst]);

  return (
    <Card>
      <CardTop>
        <h2 ref={headingRef} tabIndex={-1}>
          {trait.name}
        </h2>
        {trait.status === "draft" && <DraftTag />}
        <Button
          aria-label="Close"
          onClick={onClose}
          size="icon"
          variant="ghost"
        >
          <X aria-hidden="true" size={20} />
        </Button>
      </CardTop>
      <Questions>
        <p>
          {trait.subtitle}.{" "}
          <NextLink
            aria-label={`Read more about ${trait.name}`}
            href={`/neurodiversity/trait-map/${trait.id}`}
          >
            Read more
          </NextLink>
        </p>
        {failed && (
          <Unsaved role="alert">
            That change couldn’t be saved. Your browser may be blocking storage
            for this site, or be out of space.
          </Unsaved>
        )}
        <ScorePicker current={answer} onAnswer={onAnswer} trait={trait} />
      </Questions>
      {related.length > 0 && (
        <Related aria-label="Related traits">
          {related.map(({ id, name, relation }) => (
            <li key={id}>
              <button onClick={() => onRelated(id)} type="button">
                <span>{relation}</span> {name}
              </button>
            </li>
          ))}
        </Related>
      )}
    </Card>
  );
}

function Key({ draftCount }: { draftCount: number }) {
  return (
    <KeyBox>
      <summary>What the stars mean</summary>
      <p>
        A bigger star applies to you more. A dot is a score of 0, and a dotted
        circle has no score.
      </p>
      <EffectKey />
      <p>
        Zoom in to see those marks and more names. Lines join related traits
        that both score 3 or more. Choose a star to see all its links, or a
        circle’s name to zoom to it. Where a star sits says nothing about you:
        each trait is always in the same place, so maps are easy to compare.
      </p>
      <p>Drafts have names in italics.</p>
      <DraftsToggle count={draftCount} />
    </KeyBox>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

/* Fills the screen under the site's menu, so the page itself never needs to
   scroll and the sky can have those gestures */
const Page = styled.main`
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 65px);
  min-height: 420px;

  @media print {
    display: block;
    height: auto;
  }
`;

/* The whole constellation, whatever part of it is on screen */
const Paper = styled.div`
  display: none;

  @media print {
    display: block;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
    margin-top: 10px;
    padding: 0;
    list-style: none;
    font-size: 0.85rem;
  }

  li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
`;

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 20px;
  padding: 8px 16px;

  @media (max-width: 600px) {
    column-gap: 12px;
  }

  border-bottom: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));

  h1 {
    flex: 1 1 auto;
    font-size: 1.25rem;
    line-height: 1.2;
  }
`;

const BackLink = styled(NextLink)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));

  &:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;

const Find = styled.select`
  flex: 0 1 240px;
  min-width: 150px;

  /* Shares its row with the link, to leave more room for the sky */
  @media (max-width: 600px) {
    flex: 1 1 150px;
  }

  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--color-grey-500);
  border-radius: 8px;
  font: inherit;
  font-size: 1rem;
  background: light-dark(var(--surface), var(--color-grey-800));
  color: inherit;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const Area = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;

const ZoomButtons = styled.div`
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;

  /* There's more room above the stars than beside them */
  @media (max-width: 600px) {
    flex-direction: row;
  }

  button {
    width: 44px;
    height: 44px;
  }
`;

const KeyBox = styled.details`
  position: absolute;
  top: 12px;
  left: 12px;
  max-width: min(320px, calc(100% - 80px));
  max-height: calc(100% - 24px);
  overflow-y: auto;
  padding-inline: 14px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  border-radius: 8px;
  font-size: 0.9rem;
  background: light-dark(var(--surface), var(--color-grey-800));

  summary {
    padding-block: 11px;
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid var(--color-primary-500);
    border-radius: 4px;
  }

  p,
  ul {
    margin-bottom: 12px;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  > :last-child {
    margin-bottom: 14px;
  }

  @media (max-width: 600px) {
    max-width: calc(100% - 180px);

    &[open] {
      z-index: 1;
      max-width: calc(100% - 24px);
    }
  }
`;

const Panel = styled.div`
  position: absolute;
  right: 12px;
  bottom: 12px;
  left: 12px;
  display: flex;
  max-width: 520px;
  /* Leaves room for the chosen star. roomBesidePanel in useSkyView matches this. */
  max-height: max(70%, 100% - 156px);
  margin-inline: auto;

  /* Beside the stars instead of over them. WIDE in useSkyView matches this. */
  @media (min-width: 900px) {
    right: 68px;
    left: auto;
    width: 380px;
    max-height: calc(100% - 24px);
  }

  /* Lets the sky be dragged when there's nothing here */
  pointer-events: none;
`;

/* For screen readers */
const Unseen = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const Unsaved = styled.p`
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 0.9rem;
  background: light-dark(var(--color-rose-100), var(--color-rose-950));
`;

const Card = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  border-radius: 12px;
  --card: light-dark(var(--surface), var(--color-grey-800));
  background: var(--card);
  pointer-events: auto;

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

/* Scrolls if it has to, so the links to follow are always in reach */
const Questions = styled.div`
  min-height: 0;
  margin-inline: -4px;
  padding-inline: 4px;
  overflow-y: auto;
  font-size: 0.95rem;
  line-height: 1.4;
  /* A shadow at the bottom edge until everything has been scrolled into view */
  background:
    linear-gradient(var(--card), var(--card)) bottom / 100% 14px no-repeat local,
    linear-gradient(transparent, light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.6)))
      bottom / 100% 10px no-repeat scroll;
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;

  h2 {
    font-size: 1.15rem;
    line-height: 1.25;
  }

  h2:focus {
    outline: none;
  }

  button {
    margin-left: auto;
  }
`;

/* One row that scrolls sideways, so it never covers much of the sky */
const Related = styled.ul`
  display: flex;
  flex: none;
  gap: 8px;
  margin: 12px -4px 0;
  padding: 4px;
  overflow-x: auto;
  list-style: none;

  li {
    flex: none;
  }

  button {
    min-height: 44px;
    padding: 4px 12px;
    border: 1px solid var(--color-grey-500);
    border-radius: 8px;
    font: inherit;
    font-size: 0.9rem;
    line-height: 1.3;
    text-align: left;
    background: none;
    color: inherit;
    cursor: pointer;
  }

  button:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-700));
  }

  button:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }

  span {
    display: block;
    font-size: 0.8rem;
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
  }
`;
