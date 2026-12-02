import { CircleCheck } from "lucide-react";
import { styled } from "next-yak";
import { BurnoutZoneBadge } from "@/components/energy-planner/BurnoutZoneBadge";
import { RECOVERY_LEVELS, ZONE_GUIDANCE } from "@/lib/wellness/burnout";
import type { BurnoutCheckIn, WellnessEntry } from "@/lib/wellness/schema";

/**
 * Shown once this period's check is saved. When the burnout check-in landed
 * in amber or red, the matching recovery ideas stay in view as a reminder.
 */
export function WellnessCheckDone({
  entry,
  burnout,
  onEdit,
}: {
  entry: WellnessEntry;
  burnout?: BurnoutCheckIn;
  onEdit: () => void;
}) {
  const zone = entry.burnout?.zone;
  const guidance = zone && zone !== "green" ? ZONE_GUIDANCE[zone] : undefined;
  const level = guidance
    ? RECOVERY_LEVELS.find((l) => l.key === guidance.level)
    : undefined;
  const ideas = guidance ? (burnout?.levels[guidance.level] ?? []) : [];

  return (
    <Root aria-label="Wellness check done">
      <Row>
        <Done>
          <CircleCheck aria-hidden size={16} />
          Wellness check done
        </Done>
        {zone && <BurnoutZoneBadge zone={zone} />}
        <EditButton
          aria-label="Edit today's check"
          onClick={onEdit}
          type="button"
        >
          Edit
        </EditButton>
      </Row>
      {guidance && level && (
        <Reminder>
          {guidance.advice}
          {ideas.length > 0 && (
            <>
              {" "}
              Your level {level.number} ideas: {ideas.join(", ")}.
            </>
          )}
        </Reminder>
      )}
    </Root>
  );
}

const Root = styled.section`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 10px;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-100), var(--color-primary-900));
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const Done = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  color: light-dark(var(--color-grey-700), var(--color-grey-200));

  svg {
    color: var(--color-secondary-500);
  }
`;

const EditButton = styled.button`
  margin-left: auto;
  background: none;
  border: none;
  padding: 4px 6px;
  font-family: inherit;
  font-size: 0.85rem;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const Reminder = styled.p`
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;
