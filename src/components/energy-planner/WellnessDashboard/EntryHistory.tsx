import { Trash2 } from "lucide-react";
import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { BurnoutZoneBadge } from "@/components/energy-planner/BurnoutZoneBadge";
import { WARNING_SIGN_CATEGORIES } from "@/lib/wellness/burnout";
import type { WellnessEntry } from "@/lib/wellness/schema";
import { formatEntryDate, formatMonth } from "./format";

const ZONE_NAMES = { green: "Green", amber: "Amber", red: "Red" } as const;

export function EntryHistory({
  entries,
  onDelete,
}: {
  /** Newest first */
  entries: WellnessEntry[];
  /** Omit for read-only history */
  onDelete?: (id: string) => void;
}) {
  return (
    <EntriesList aria-label="Wellness entries">
      {entries.map((entry, i) => {
        const month = formatMonth(entry.date);
        const startsMonth =
          i === 0 || formatMonth(entries[i - 1].date) !== month;
        const date = formatEntryDate(entry.date);
        const rated = entry.metrics.filter((m) => m.value !== null);
        return (
          <li key={entry.id}>
            {startsMonth && <MonthHeading>{month}</MonthHeading>}
            <EntryCard>
              <EntryHead>
                <EntryDate>{date}</EntryDate>
                {entry.burnout && (
                  <BurnoutZoneBadge zone={entry.burnout.zone}>
                    {ZONE_NAMES[entry.burnout.zone]} ·{" "}
                    {entry.burnout.ticked.length}{" "}
                    {entry.burnout.ticked.length === 1 ? "sign" : "signs"}
                  </BurnoutZoneBadge>
                )}
                {onDelete && (
                  <DeleteSlot>
                    <Button
                      aria-label={`Delete entry from ${date}`}
                      intent="danger"
                      onClick={() => onDelete(entry.id)}
                      size="icon"
                      title={`Delete entry from ${date}`}
                      variant="ghost"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </DeleteSlot>
                )}
              </EntryHead>

              {rated.length > 0 ? (
                <Ratings>
                  {rated.map((m) => (
                    <Rating key={m.metricId}>
                      <RatingLabel>{m.label}</RatingLabel>
                      <Meter aria-hidden>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <MeterDot
                            data-on={m.value !== null && n <= m.value}
                            key={n}
                          />
                        ))}
                      </Meter>
                      <RatingValue>{m.value}</RatingValue>
                    </Rating>
                  ))}
                </Ratings>
              ) : (
                !entry.burnout && <Muted>No ratings recorded</Muted>
              )}

              {entry.burnout && entry.burnout.ticked.length > 0 && (
                <Signs>
                  <SignsSummary>
                    Warning signs ticked ({entry.burnout.ticked.length} of{" "}
                    {entry.burnout.outOf})
                  </SignsSummary>
                  <SignGroups>
                    {WARNING_SIGN_CATEGORIES.map(({ id, label }) => {
                      const ticked = entry.burnout?.ticked.filter(
                        (s) => s.category === id,
                      );
                      if (!ticked?.length) return null;
                      return (
                        <SignGroup key={id}>
                          <dt>{label}</dt>
                          <dd>{ticked.map((s) => s.label).join(", ")}</dd>
                        </SignGroup>
                      );
                    })}
                  </SignGroups>
                </Signs>
              )}

              {entry.note && <EntryNote>{entry.note}</EntryNote>}
            </EntryCard>
          </li>
        );
      })}
    </EntriesList>
  );
}

const EntriesList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const MonthHeading = styled.h3`
  margin: 12px 0 10px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));

  li:first-child > & {
    margin-top: 0;
  }
`;

const EntryCard = styled.article`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px 16px 20px;
  background-color: light-dark(var(--surface), var(--tint-card));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  border-radius: 12px;
`;

const EntryHead = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-height: 36px;
`;

const EntryDate = styled.span`
  font-size: 0.95rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const DeleteSlot = styled.div`
  margin-left: auto;
  margin-right: -8px;
`;

const Ratings = styled.div`
  display: grid;
  grid-template-columns: minmax(0, max-content) auto auto;
  align-items: center;
  gap: 8px 14px;
  justify-content: start;
`;

const Rating = styled.div`
  display: contents;
`;

const RatingLabel = styled.span`
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const Meter = styled.span`
  display: inline-flex;
  gap: 4px;
`;

const MeterDot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: light-dark(var(--color-primary-100), var(--color-primary-900));

  &[data-on="true"] {
    background-color: var(--color-primary-500);
  }
`;

const RatingValue = styled.span`
  font-size: 0.85rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
`;

const Muted = styled.p`
  margin: 0;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Signs = styled.details`
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const SignsSummary = styled.summary`
  cursor: pointer;
  width: fit-content;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const SignGroups = styled.dl`
  display: grid;
  gap: 6px;
  margin: 10px 0 0;
`;

const SignGroup = styled.div`
  dt {
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
  }

  dd {
    margin: 2px 0 0;
    line-height: 1.45;
  }
`;

const EntryNote = styled.p`
  margin: 0;
  padding: 8px 12px;
  border-left: 3px solid light-dark(var(--color-primary-200), var(--color-primary-700));
  background-color: light-dark(var(--color-grey-50), var(--tint-raised));
  border-radius: 0 6px 6px 0;
  font-size: 0.85rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;
