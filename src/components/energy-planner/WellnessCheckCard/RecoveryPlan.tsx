import { styled } from "next-yak";
import { BurnoutZoneBadge } from "@/components/energy-planner/BurnoutZoneBadge";
import {
  getBurnoutZone,
  RECOVERY_LEVELS,
  ZONE_GUIDANCE,
} from "@/lib/wellness/burnout";
import type { BurnoutCheckIn } from "@/lib/wellness/schema";

/** The zone a tick count lands in, and the user's own ideas for that level. */
export function RecoveryPlan({
  burnout,
  tickedCount,
}: {
  burnout: BurnoutCheckIn;
  tickedCount: number;
}) {
  const zone = getBurnoutZone(tickedCount, burnout);
  const guidance = ZONE_GUIDANCE[zone];
  const level = RECOVERY_LEVELS.find((l) => l.key === guidance.level);
  const ideas = burnout.levels[guidance.level];

  return (
    <Plan aria-label="Recovery plan" data-zone={zone}>
      {/* Only the zone is announced as signs are ticked, not the whole plan */}
      <span aria-live="polite">
        <BurnoutZoneBadge zone={zone}>{guidance.label}</BurnoutZoneBadge>
      </span>
      <Advice>{guidance.advice}</Advice>
      {level && (
        <LevelBlock>
          <LevelTitle>
            Level {level.number}: {level.title}
          </LevelTitle>
          {ideas.length > 0 ? (
            <Ideas>
              {ideas.map((idea) => (
                <li key={idea}>{idea}</li>
              ))}
            </Ideas>
          ) : (
            <NoIdeas>
              No ideas saved for this level yet. You can add some in the
              wellness check settings.
            </NoIdeas>
          )}
        </LevelBlock>
      )}
    </Plan>
  );
}

const Plan = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 10px;
  background-color: light-dark(var(--surface), var(--color-grey-900));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  border-left: 4px solid var(--color-secondary-500);

  &[data-zone="amber"] {
    border-left-color: var(--color-orange-500);
  }

  &[data-zone="red"] {
    border-left-color: var(--color-rose-500);
  }
`;

const Advice = styled.p`
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const LevelBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const LevelTitle = styled.p`
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const Ideas = styled.ul`
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.85rem;
  line-height: 1.5;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const NoIdeas = styled.p`
  margin: 0;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
