import { styled } from "next-yak";
import type { UncompletedActivity } from "@/hooks/useAvailableActivities";
import { UncompletedActivityCard } from "../UncompletedActivityCard";

interface UncompletedActivitiesSectionProps {
  activities: UncompletedActivity[];
}

export function UncompletedActivitiesSection({
  activities,
}: UncompletedActivitiesSectionProps) {
  if (activities.length === 0) return null;

  return (
    <Section data-testid="uncompleted-activities">
      <Heading>
        Still waiting from earlier days, no rush ({activities.length})
      </Heading>
      <Hint>
        Done if you did it, Today to move it here, or Later to keep it for
        another day.
      </Hint>
      <List>
        {activities.map(({ activity, instanceId, fromDate, carriedOver }) => (
          <UncompletedActivityCard
            activity={activity}
            carriedOver={carriedOver}
            fromDate={fromDate}
            instanceId={instanceId}
            key={`${instanceId}-${fromDate}`}
          />
        ))}
      </List>
    </Section>
  );
}

const Section = styled.section`
  background-color: light-dark(var(--color-orange-50), oklch(25% 0.05 50));
  border: 1px solid var(--color-orange-300);
  border-radius: var(--radius-lg);
  padding: 16px;
  margin-bottom: 24px;
`;

const Heading = styled.h3`
  color: light-dark(var(--color-orange-900), var(--color-orange-100));
  margin-bottom: 12px;
  font-size: var(--text-md);
`;

const Hint = styled.p`
  color: light-dark(var(--color-orange-900), var(--color-orange-100));
  font-size: var(--text-sm);
  margin: -6px 0 12px;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;
