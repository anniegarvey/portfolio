"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { styled } from "next-yak";
import { type Ref, Suspense, useId, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { QUERIES } from "@/lib/constants";
import {
  EVIDENCE_LEVELS,
  matchedTerm,
  matchesFilters,
  NO_FILTERS,
  type TraitFilters,
  type TraitGroup,
} from "@/lib/neurodiversity/traitMap/explore";
import { DraftsToggle } from "./DraftsToggle";
import { EvidenceTag } from "./Tags";
import { TraitLink, TraitList } from "./TraitLink";
import { useShowDrafts } from "./useShowDrafts";

interface TraitBrowserProps {
  groups: TraitGroup[];
  neurotypes: { id: string; name: string }[];
}

/** Search, filters and the list of traits. */
export function TraitBrowser(props: TraitBrowserProps) {
  return (
    // The server doesn't know the address's filters, so it sends the whole list
    <Suspense fallback={<Browser {...props} initial={NO_FILTERS} />}>
      <BrowserFromAddress {...props} />
    </Suspense>
  );
}

function BrowserFromAddress(props: TraitBrowserProps) {
  const params = useSearchParams();
  const pick = (key: string, allowed: string[]) =>
    allowed.find((value) => value === params.get(key)) ?? "";
  return (
    <Browser
      {...props}
      initial={{
        query: params.get("query") ?? "",
        neurotype: pick(
          "neurotype",
          props.neurotypes.map(({ id }) => id),
        ),
        evidence: pick("evidence", Object.keys(EVIDENCE_LEVELS)),
      }}
    />
  );
}

/** Keeps the filters in the address, so going back to the list restores them. */
function saveToAddress(filters: TraitFilters) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

function Browser({
  groups,
  neurotypes,
  initial,
}: TraitBrowserProps & { initial: TraitFilters }) {
  const [filters, setFilters] = useState(initial);
  const [showDrafts] = useShowDrafts();
  const searchRef = useRef<HTMLInputElement>(null);

  const update = (change: Partial<TraitFilters>) => {
    const next = { ...filters, ...change };
    setFilters(next);
    saveToAddress(next);
  };

  const matching = groups.map((group) => ({
    ...group,
    traits: group.traits.filter((trait) => matchesFilters(trait, filters)),
  }));
  const shown = matching
    .map((group) => ({
      ...group,
      traits: group.traits.filter(
        ({ status }) => showDrafts || status === "reviewed",
      ),
    }))
    .filter(({ traits }) => traits.length > 0);
  const matchCount = matching.flatMap(({ traits }) => traits).length;
  const draftCount = matching
    .flatMap(({ traits }) => traits)
    .filter(({ status }) => status === "draft").length;
  const shownCount = shown.flatMap(({ traits }) => traits).length;
  const filtered = Object.values(filters).some((value) => value.trim());

  return (
    <Columns>
      <Filters aria-label="Search and filter traits" role="search">
        <SearchBox
          onChange={(query) => update({ query })}
          ref={searchRef}
          value={filters.query}
        />
        <Choices
          legend="Linked with"
          onChange={(neurotype) => update({ neurotype })}
          options={neurotypes}
          value={filters.neurotype}
        />
        <Choices
          legend="Evidence"
          onChange={(evidence) => update({ evidence })}
          options={Object.entries(EVIDENCE_LEVELS).map(([id, { label }]) => ({
            id,
            name: label,
          }))}
          value={filters.evidence}
        />
        <Key>
          <summary>What the evidence levels mean</summary>
          <dl>
            {Object.entries(EVIDENCE_LEVELS).map(([id, { label, hint }]) => (
              <div key={id}>
                <dt>{label}</dt>
                <dd>{hint}</dd>
              </div>
            ))}
          </dl>
        </Key>
        {filtered && (
          <Button
            onClick={() => {
              update(NO_FILTERS);
              // This button is about to go, so don't leave focus nowhere
              searchRef.current?.focus();
            }}
            size="sm"
            variant="outline"
          >
            Clear search and filters
          </Button>
        )}
      </Filters>

      <Results>
        <Count role="status">
          {shownCount === 1 ? "1 trait" : `${shownCount} traits`} shown
        </Count>
        <DraftsToggle count={draftCount} />
        {matchCount === 0 && (
          <p>
            No traits match. Try another word for it, or fewer filters. This map
            is still growing, so it may not be here yet.
          </p>
        )}
        {shown.map((group) => (
          <section aria-labelledby={`group-${group.id}`} key={group.id}>
            <GroupName id={`group-${group.id}`}>{group.name}</GroupName>
            <TraitList>
              {group.traits.map((trait) => {
                const term = matchedTerm(trait, filters.query);
                return (
                  <TraitLink
                    key={trait.id}
                    label={trait.kind === "overview" ? "Overview" : undefined}
                    trait={trait}
                  >
                    {term && <AlsoCalled>Also called “{term}”</AlsoCalled>}
                    {trait.neurotypes.length > 0 && (
                      <Tags>
                        {trait.neurotypes.map(({ id, name, evidence }) => (
                          <EvidenceTag
                            evidence={evidence}
                            key={id}
                            neurotype={name}
                          />
                        ))}
                      </Tags>
                    )}
                  </TraitLink>
                );
              })}
            </TraitList>
          </section>
        ))}
      </Results>
    </Columns>
  );
}

function SearchBox({
  value,
  onChange,
  ref,
}: {
  value: string;
  onChange: (value: string) => void;
  ref: Ref<HTMLInputElement>;
}) {
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id}>Search by any name</FieldLabel>
      <SearchField>
        <Search aria-hidden="true" size={18} />
        <input
          autoComplete="off"
          id={id}
          onChange={(event) => onChange(event.target.value)}
          ref={ref}
          type="search"
          value={value}
        />
      </SearchField>
    </div>
  );
}

function Choices({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const name = useId();
  return (
    <Fieldset>
      <legend>{legend}</legend>
      <Pills>
        {[{ id: "", name: "Any" }, ...options].map((option) => (
          <Pill key={option.id}>
            <input
              checked={option.id === value}
              name={name}
              onChange={() => onChange(option.id)}
              type="radio"
            />
            {option.name}
          </Pill>
        ))}
      </Pills>
    </Fieldset>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
  padding-block: 32px 64px;

  @media (${QUERIES.DESKTOP_UP}) {
    grid-template-columns: 220px minmax(0, 1fr);
    align-items: start;
    gap: 48px;
  }
`;

const Filters = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;

  @media (${QUERIES.DESKTOP_UP}) {
    position: sticky;
    top: 24px;
  }
`;

const FieldLabel = styled.label`
  display: block;
  margin-bottom: 6px;
  font-size: 0.95rem;
  font-weight: 600;
`;

const SearchField = styled.div`
  position: relative;

  svg {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
    pointer-events: none;
  }

  input {
    width: 100%;
    min-height: 44px;
    padding: 8px 12px 8px 38px;
    border: 1px solid var(--color-grey-500);
    border-radius: 8px;
    font: inherit;
    font-size: 1rem;
    background: light-dark(var(--surface), var(--color-grey-800));
    color: inherit;
  }

  input:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const Fieldset = styled.fieldset`
  border: 0;
  min-width: 0;

  legend {
    margin-bottom: 6px;
    font-size: 0.95rem;
    font-weight: 600;
  }
`;

const Pills = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Pill = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 4px 14px;
  border: 1px solid var(--color-grey-500);
  border-radius: 8px;
  font-size: 0.95rem;
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-800));
  }

  &:has(input:checked) {
    border-color: light-dark(var(--color-primary-700), var(--color-primary-300));
    background: light-dark(var(--color-primary-200), var(--color-primary-950));
    color: light-dark(var(--color-primary-800), var(--color-primary-200));
    font-weight: 600;
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }

  @media (forced-colors: active) {
    &:has(input:checked) {
      outline: 2px solid Highlight;
    }
  }

  @media (${QUERIES.DESKTOP_UP}) {
    min-height: 36px;
  }
`;

const Key = styled.details`
  font-size: 0.9rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  summary {
    padding-block: 8px;
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid var(--color-primary-500);
    border-radius: 4px;
  }

  div {
    margin-bottom: 8px;
  }

  dt {
    font-weight: 600;
  }
`;

const Results = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 24px;
`;

const Count = styled.p`
  font-size: 0.95rem;
  margin-bottom: -12px;
`;

const GroupName = styled.h2`
  margin-bottom: 8px;
  font-size: 1.4rem;
  line-height: 1.25;
`;

const Tags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

const AlsoCalled = styled.p`
  font-size: 0.9rem;
  font-style: italic;
`;
