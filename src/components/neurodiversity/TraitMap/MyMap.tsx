"use client";

import Link from "next/link";
import { styled } from "next-yak";
import {
  type MyMap as Answers,
  EMPTY_MAP,
  type ScorableGroup,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { DraftsToggle } from "./DraftsToggle";
import { MyMapFile } from "./MyMapFile";
import { ScoreTrait } from "./ScoreTrait";
import { useMyMap } from "./useMyMap";
import { useShowDrafts } from "./useShowDrafts";

/** Where a visitor scores the traits for themselves. */
export function MyMap({ groups }: { groups: ScorableGroup[] }) {
  const { map, saved, failed, save, remove } = useMyMap();
  const [showDrafts] = useShowDrafts();
  const all = groups.flatMap(({ traits }) => traits);
  const shown = groups
    .map((group) => ({
      ...group,
      traits: group.traits.filter(
        ({ status }) => showDrafts || status === "reviewed",
      ),
    }))
    .filter(({ traits }) => traits.length > 0);

  return (
    <Page>
      <Intro>
        <p>
          Pick how much each trait applies to you, from 0 to 4. A higher score
          only means it applies more. That isn’t bad, and many traits can be
          helpful. After you pick a score, you can also say whether that trait
          mostly helps you, gets in the way, or both.
        </p>
        <p>
          Skip anything you like, and change your answers whenever you want.
          These scores are for reflection. They haven’t been tested as a
          measure, and they’re never added up or matched to a neurotype.
        </p>
        <p>
          Your answers are saved only in this browser as you go, and never sent
          anywhere. You can <a href="#your-map">export or delete them</a> at the
          end of the page, or read more about{" "}
          <Link href="/privacy">privacy</Link>.
        </p>
        <p>
          <Link href="/neurodiversity/trait-map/my-map/constellation">
            See your constellation
          </Link>
          , which draws your answers as stars.
        </p>
      </Intro>

      {failed && (
        <Unsaved role="alert">
          That change couldn’t be saved. Your browser may be blocking storage
          for this site, or be out of space.
        </Unsaved>
      )}

      {map ? (
        <>
          <DraftsToggle
            count={all.filter(({ status }) => status === "draft").length}
          />
          <Groups groups={shown} map={map} onChange={save} />
        </>
      ) : (
        <Problem role="alert">
          Your saved map can’t be read, so nothing here will change it. Export
          it if you want to keep a copy, then delete it to start again.
        </Problem>
      )}

      <MyMapFile map={map} onDelete={remove} onImport={save} saved={saved} />
    </Page>
  );
}

function Groups({
  groups,
  map,
  onChange,
}: {
  groups: ScorableGroup[];
  map: Answers;
  onChange: (map: Answers) => unknown;
}) {
  const answer = (id: string, next: TraitAnswer) =>
    onChange({ ...EMPTY_MAP, answers: { ...map.answers, [id]: next } });

  return groups.map(({ id, name, traits }) => (
    <section aria-labelledby={`group-${id}`} key={id}>
      <GroupHeader>
        <h2 id={`group-${id}`}>{name}</h2>
        <p>
          {traits.filter((trait) => map.answers[trait.id]).length} of{" "}
          {traits.length} done
        </p>
      </GroupHeader>
      {traits.map((trait) => (
        <ScoreTrait
          current={map.answers[trait.id]}
          key={trait.id}
          onAnswer={(next) => answer(trait.id, next)}
          trait={trait}
        />
      ))}
    </section>
  ));
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 40px;
  padding-block: 32px 64px;
`;

const Intro = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 65ch;

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const Problem = styled.p`
  padding: 14px 18px;
  border-radius: 10px;
  background: light-dark(var(--color-rose-100), var(--color-rose-950));
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

/* Stays in view, wherever on the page the answer was */
const Unsaved = styled(Problem)`
  position: sticky;
  top: 12px;
  z-index: 2;
`;

const GroupHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 16px;
  margin-bottom: 8px;

  h2 {
    font-size: 1.4rem;
    line-height: 1.25;
  }

  p {
    font-size: 0.95rem;
    color: light-dark(var(--color-grey-700), var(--color-grey-300));
  }
`;
