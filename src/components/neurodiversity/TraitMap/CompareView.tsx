"use client";

import { X } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { QUERIES } from "@/lib/constants";
import {
  type ComparedGroup,
  type ComparedTrait,
  SIDES,
  type Side,
} from "@/lib/neurodiversity/traitMap/compare";
import { ConnectionLines } from "./ConnectionLines";
import { DraftsToggle } from "./DraftsToggle";
import { DraftTag, EvidenceTag } from "./Tags";
import { TraitLink, TraitList } from "./TraitLink";
import { useShowDrafts } from "./useShowDrafts";

interface CompareViewProps {
  groups: ComparedGroup[];
  /** The names of the two neurotypes, in the order they were compared. */
  names: [string, string];
}

/** Two neurotypes' traits side by side, as a map or a list. */
export function CompareView({ groups, names }: CompareViewProps) {
  const [showDrafts] = useShowDrafts();
  const [view, setView] = useLocalPreference("trait-map-compare", "map");
  const columns: Record<Side, string> = {
    // "So far", because a missing link means nobody has looked yet
    first: `${names[0]} so far`,
    both: "Both",
    second: `${names[1]} so far`,
  };
  const shown = groups
    .map((group) => ({
      ...group,
      traits: group.traits.filter(
        ({ status }) => showDrafts || status === "reviewed",
      ),
    }))
    .filter(({ traits }) => traits.length > 0);
  const draftCount = groups
    .flatMap(({ traits }) => traits)
    .filter(({ status }) => status === "draft").length;

  return (
    <Stack>
      <Intro>
        <p>
          A trait under one neurotype isn’t only found there. It means a link
          with the other one hasn’t been looked at yet.
        </p>
        <ViewButton>
          <Button
            onClick={() => setView(view === "map" ? "list" : "map")}
            size="sm"
            variant="outline"
          >
            {view === "map" ? "Show as a list" : "Show as a map"}
          </Button>
        </ViewButton>
      </Intro>
      <DraftsToggle count={draftCount} />
      {view === "map" && (
        <WideOnly>
          <CompareMap columns={columns} groups={shown} />
        </WideOnly>
      )}
      {/* The map needs a wide screen, so narrow ones always get the list */}
      <List data-narrow-only={view === "map"}>
        {shown.map(({ id, name, traits }) => (
          <section aria-labelledby={`list-${id}`} key={id}>
            <h2 id={`list-${id}`}>{name}</h2>
            {SIDES.filter((side) => traits.some((t) => t.side === side)).map(
              (side) => (
                <div key={side}>
                  <h3>{columns[side]}</h3>
                  <TraitList>
                    {traits
                      .filter((trait) => trait.side === side)
                      .map((trait) => (
                        <TraitLink key={trait.id} trait={trait}>
                          <EvidenceTags trait={trait} />
                        </TraitLink>
                      ))}
                  </TraitList>
                </div>
              ),
            )}
          </section>
        ))}
      </List>
    </Stack>
  );
}

function CompareMap({
  groups,
  columns,
}: {
  groups: ComparedGroup[];
  columns: Record<Side, string>;
}) {
  const [selectedId, setSelectedId] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const traits = groups.flatMap((group) => group.traits);
  // Hiding drafts can take the selected trait away
  const selected = traits.find(({ id }) => id === selectedId);
  const related = (selected?.related ?? []).filter(({ id }) =>
    traits.some((trait) => trait.id === id),
  );

  const close = () => {
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-trait="${selectedId}"]`)
      ?.focus();
    setSelectedId("");
  };

  return (
    <MapColumns>
      <Grid ref={gridRef}>
        {selected && (
          <ConnectionLines
            container={gridRef}
            from={selected.id}
            to={related.map(({ id, relation }) => ({
              id,
              contrast: relation === "Contrasts with",
            }))}
          />
        )}
        {/* Each list below is labelled with its column's name */}
        <ColumnNames aria-hidden="true">
          {SIDES.map((side) => (
            <span key={side}>{columns[side]}</span>
          ))}
        </ColumnNames>
        {groups.map((group) => (
          <section aria-labelledby={`map-${group.id}`} key={group.id}>
            <h2 id={`map-${group.id}`}>{group.name}</h2>
            <Row>
              {SIDES.map((side) => {
                const cell = group.traits.filter((t) => t.side === side);
                if (cell.length === 0) return <div key={side} />;
                return (
                  <ul aria-label={columns[side]} key={side}>
                    {cell.map(({ id, name, status }) => (
                      <li key={id}>
                        <Card
                          aria-pressed={id === selected?.id}
                          data-related={related.some((r) => r.id === id)}
                          data-trait={id}
                          onClick={() =>
                            setSelectedId(id === selected?.id ? "" : id)
                          }
                          type="button"
                        >
                          {name} {status === "draft" && <DraftTag />}
                        </Card>
                      </li>
                    ))}
                  </ul>
                );
              })}
            </Row>
          </section>
        ))}
      </Grid>
      <SidePanel aria-label="Chosen trait">
        {selected ? (
          <Details key={selected.id} onClose={close} trait={selected} />
        ) : (
          <p>
            Choose a trait to see how it’s linked, and draw lines to the traits
            it’s connected to.
          </p>
        )}
      </SidePanel>
    </MapColumns>
  );
}

function Details({
  trait,
  onClose,
}: {
  trait: ComparedTrait;
  onClose: () => void;
}) {
  const [showDrafts] = useShowDrafts();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const related = trait.related.filter(
    ({ status }) => showDrafts || status === "reviewed",
  );

  // Otherwise a keyboard has to go through every other trait to get here
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Panel
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <PanelTop>
        <h2 ref={headingRef} tabIndex={-1}>
          {trait.name}
        </h2>
        <Button
          aria-label="Close"
          onClick={onClose}
          size="icon"
          variant="ghost"
        >
          <X aria-hidden="true" size={20} />
        </Button>
      </PanelTop>
      {trait.status === "draft" && <DraftTag />}
      <p>{trait.description}</p>
      <EvidenceTags trait={trait} />
      {trait.notes.map(({ neurotype, note }) => (
        <Note key={neurotype}>
          <strong>{neurotype}:</strong> {note}
        </Note>
      ))}
      {related.length > 0 && (
        <>
          <h3>Connected to</h3>
          <TraitList>
            {related.map((item) => (
              <TraitLink key={item.id} label={item.relation} trait={item} />
            ))}
          </TraitList>
        </>
      )}
      <h3>More</h3>
      <TraitList>
        <TraitLink
          trait={{
            ...trait,
            name: `${trait.name}: full page`,
            subtitle: "Examples, how it can help or be hard, and sources",
            status: "",
          }}
        />
      </TraitList>
    </Panel>
  );
}

function EvidenceTags({ trait }: { trait: ComparedTrait }) {
  return (
    <Tags>
      {trait.neurotypes.map(({ id, name, evidence }) => (
        <EvidenceTag evidence={evidence} key={id} neurotype={name} />
      ))}
    </Tags>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Stack = styled.div`
  display: grid;
  gap: 24px;
  padding-block: 24px 64px;
`;

const Intro = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;

  p {
    max-width: 60ch;
  }
`;

const ViewButton = styled.div`
  display: none;

  @media (${QUERIES.DESKTOP_UP}) {
    display: block;
  }
`;

const WideOnly = styled.div`
  display: none;

  @media (${QUERIES.DESKTOP_UP}) {
    display: block;
  }
`;

const List = styled.div`
  display: grid;
  gap: 32px;
  max-width: 85ch;

  h2 {
    font-size: 1.4rem;
    line-height: 1.25;
  }

  h3 {
    margin: 16px 0 8px;
    font-size: 1rem;
    font-weight: 600;
  }

  @media (${QUERIES.DESKTOP_UP}) {
    &[data-narrow-only="true"] {
      display: none;
    }
  }
`;

const MapColumns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  align-items: start;
  gap: 32px;
`;

const Grid = styled.div`
  position: relative;
  display: grid;
  gap: 24px;

  h2 {
    margin-bottom: 8px;
    font-size: 1.1rem;
    line-height: 1.25;
  }
`;

const THREE_COLUMNS = "repeat(3, minmax(0, 1fr))";

const ColumnNames = styled.div`
  display: grid;
  grid-template-columns: ${THREE_COLUMNS};
  gap: 40px;
  padding-bottom: 8px;
  border-bottom: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));
  font-weight: 600;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: ${THREE_COLUMNS};
  gap: 40px;

  ul {
    display: grid;
    align-content: start;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
`;

const Card = styled.button`
  /* Keeps the card above the lines */
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--color-grey-500);
  border-radius: 8px;
  font: inherit;
  font-size: 0.95rem;
  line-height: 1.35;
  text-align: left;
  background: light-dark(var(--surface), var(--color-grey-800));
  color: inherit;
  cursor: pointer;

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-700));
  }

  &[data-related="true"] {
    border-color: light-dark(var(--color-primary-600), var(--color-primary-400));
    box-shadow: 0 0 0 1px light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &[aria-pressed="true"] {
    border-color: light-dark(var(--color-primary-700), var(--color-primary-300));
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }

  @media (forced-colors: active) {
    &[aria-pressed="true"] {
      outline: 3px solid Highlight;
    }
  }
`;

const SidePanel = styled.aside`
  position: sticky;
  top: 24px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  padding: 16px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));
  border-radius: 10px;
`;

const Panel = styled.div`
  display: grid;
  justify-items: start;
  gap: 12px;

  h3 {
    margin-top: 8px;
    font-size: 1rem;
    font-weight: 600;
  }

  ul {
    width: 100%;
  }
`;

const PanelTop = styled.div`
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 8px;
  width: 100%;

  h2 {
    font-size: 1.25rem;
    line-height: 1.3;
  }

  h2:focus {
    outline: none;
  }
`;

const Note = styled.p`
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Tags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;
