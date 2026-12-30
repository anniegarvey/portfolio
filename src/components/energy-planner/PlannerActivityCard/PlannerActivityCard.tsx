"use client";

import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from "@dnd-kit/core";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  ArrowRight,
  Check,
  CopyPlus,
  Footprints,
  GripVertical,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { css, styled } from "next-yak";
import { type MouseEvent, type ReactNode, useState } from "react";
import { Button } from "@/components/Button";
import type { MoveOptions } from "@/hooks/useDayPlan";
import { getNextDay } from "@/lib/date";
import { useEnergyPlanner } from "../../../lib/energy-planner/context";
import type {
  Activity,
  PlannedInstance,
} from "../../../lib/energy-planner/schema";
import { POINTS_FOR } from "../../../lib/points/awards";
import { usePoints } from "../../../lib/points/context";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { useFinishFlourish } from "../FinishFlourish";

export type DragHandleProps = {
  listeners: DraggableSyntheticListeners;
  attributes: DraggableAttributes;
  ref: (node: HTMLElement | null) => void;
};

// ─── Planned Activity Card ────────────────────────────────────────────────────
// Used in ZoneSection (day plan) and DragOverlay.

interface PlannedActivityCardProps {
  activity: Activity;
  instance: PlannedInstance;
  completed?: boolean;
  dayContext: "today" | "past" | "future";
  onEdit: (activity: Activity) => void;
  onToggleCompletion?: (instanceId: string) => void;
  onRemove?: (instanceId: string) => void;
  onMove?: (instanceId: string, date: string, options?: MoveOptions) => void;
  dragHandleProps?: DragHandleProps;
}

export function PlannedActivityCard({
  activity,
  instance,
  completed,
  dayContext,
  onEdit,
  onToggleCompletion,
  onRemove,
  onMove,
  dragHandleProps,
}: PlannedActivityCardProps) {
  const { awardPoints } = usePoints();
  // Only a tick here plays the animation, not opening a day with finished
  // activities on it
  const [justFinished, setJustFinished] = useState(false);
  const { flower, paint } = useFinishFlourish(activity, {
    completed,
    animate: justFinished,
  });
  const isToday = dayContext === "today";
  const isPast = dayContext === "past";

  return (
    <Card $completed={completed} $isProjected={instance.isProjected} $selected>
      {paint}
      {dragHandleProps ? (
        <DragHandle
          {...dragHandleProps.listeners}
          {...dragHandleProps.attributes}
          aria-label={`Reorder activity: ${activity.title}`}
          ref={dragHandleProps.ref}
        >
          <GripVertical size={20} />
        </DragHandle>
      ) : null}
      <ActivityContent $completed={completed}>
        <ActivityTitleRow>
          <ActivityTitle onClick={() => onEdit(activity)}>
            {activity.title}
          </ActivityTitle>
          {activity.repeatConfig ? (
            <RepeatMark title="Repeating activity">
              <RotateCw aria-hidden size={14} />
              <VisuallyHidden>Repeats</VisuallyHidden>
            </RepeatMark>
          ) : null}
        </ActivityTitleRow>
        {activity.description ? (
          <ActivityDescription onClick={() => onEdit(activity)}>
            {activity.description}
          </ActivityDescription>
        ) : null}
        <GettingStartedHelp
          activity={activity}
          completed={completed}
          isPast={isPast}
          onEdit={onEdit}
        />
        <EnergyBadges>
          <EnergyCostBadges activity={activity} />
        </EnergyBadges>
        <HelperList helpers={activity.helpers} />
      </ActivityContent>
      {flower}
      <Actions>
        {onToggleCompletion && isToday ? (
          <CompletionButton
            aria-label={completed ? "Mark as not done" : "Mark as done"}
            intent={completed ? "secondary" : "primary"}
            onClick={(e) => {
              if (!completed) {
                const energySum = Object.values(activity.energyCost).reduce(
                  (sum, cost) => sum + cost,
                  0,
                );
                awardPoints(
                  POINTS_FOR.finishingActivity + energySum,
                  e.currentTarget.getBoundingClientRect(),
                  `for finishing "${activity.title}"`,
                );
              }
              setJustFinished(!completed);
              onToggleCompletion(instance.id);
            }}
            size="icon"
            title={completed ? "Mark as not done" : "Mark as done"}
            variant="ghost"
          >
            {completed ? <Undo2 size={18} /> : <Check size={18} />}
          </CompletionButton>
        ) : null}
        {!(completed || isPast) ? (
          <MoveDropdown
            activity={activity}
            instance={instance}
            isToday={isToday}
            onMove={onMove}
            onRemove={onRemove}
          />
        ) : null}
      </Actions>
    </Card>
  );
}

// Icon and number, with the type's full name for screen readers and on hover
export function EnergyCostBadges({ activity }: { activity: Activity }) {
  const { energyTypes } = useEnergyPlanner();
  // Without a cost the usage table undercounts, so ask for one
  if (!energyTypes.some((type) => (activity.energyCost[type.id] || 0) > 0)) {
    return <NoCostBadge>No cost yet</NoCostBadge>;
  }
  return energyTypes.map((type) => {
    const value = activity.energyCost[type.id] || 0;
    if (value === 0) return null;
    return (
      <Badge $color={type.color} key={type.id} title={`${value} ${type.label}`}>
        <EnergyTypeIcon type={type} />
        {value}
        <VisuallyHidden> {type.label}</VisuallyHidden>
      </Badge>
    );
  });
}

// Hard-to-start activities get one nudge at a time: a tiny first step makes
// starting smaller, then a set time turns it into an if-then plan. Helpers
// share the line until some are chosen. Kept short enough to fit one line on a
// phone.
function getStartHint(activity: Activity, done: boolean, hardToStart: boolean) {
  if (done || !hardToStart) return null;
  const noHelpers = !activity.helpers?.length;
  if (!activity.firstStep) {
    return noHelpers
      ? "Hard to start? Add a step or helper"
      : "Hard to start? Add a tiny first step";
  }
  if (!activity.reminderTime) {
    return noHelpers
      ? "Hard to start? Add a helper or time"
      : "Hard to start? Pick a time to begin";
  }
  return null;
}

function GettingStartedHelp({
  activity,
  completed,
  isPast,
  onEdit,
}: {
  activity: Activity;
  completed?: boolean;
  isPast: boolean;
  onEdit: (activity: Activity) => void;
}) {
  const { isHardToStart } = useEnergyPlanner();
  const done = completed || isPast;
  const startHint = getStartHint(activity, done, isHardToStart(activity));
  return (
    <>
      {activity.firstStep && !done ? (
        <FirstStep>
          <Footprints aria-hidden size={14} />
          <span>First step: {activity.firstStep}</span>
        </FirstStep>
      ) : null}
      {startHint ? (
        <StartHint onClick={() => onEdit(activity)} type="button">
          {startHint}
        </StartHint>
      ) : null}
    </>
  );
}

// Shown on the day plan so activities sharing a helper can be chained together
function HelperList({ helpers }: { helpers?: string[] }) {
  if (!helpers?.length) return null;
  return (
    <Helpers>
      <Sparkles aria-hidden size={12} />
      <VisuallyHidden>Helpers:</VisuallyHidden>
      {helpers.map((helper) => (
        <Helper key={helper}>{helper}</Helper>
      ))}
    </Helpers>
  );
}

const SHIFT_LATER_REPEATS: MoveOptions = { shiftLaterRepeats: true };

// Shifting an every-day activity would change nothing, since it's due again
// on whichever day it moves to
function canShiftLaterRepeats(activity: Activity): boolean {
  const repeat = activity.repeatConfig;
  if (!repeat) return false;
  return !(repeat.unit === "days" && repeat.frequency === 1);
}

interface MoveDropdownProps {
  activity: Activity;
  instance: PlannedInstance;
  isToday: boolean;
  onMove?: (instanceId: string, date: string, options?: MoveOptions) => void;
  onRemove?: (instanceId: string) => void;
}

function MoveDropdown({
  activity,
  instance,
  isToday,
  onMove,
  onRemove,
}: MoveDropdownProps) {
  const { currentDate, moveActivityToDate, skipActivity } = useEnergyPlanner();
  const tomorrow = getNextDay(currentDate);
  const dayAfter = getNextDay(tomorrow);
  const { awardPoints } = usePoints();
  const handleMove = onMove ?? moveActivityToDate;
  // Only today's plan rewards easing off, so moving a later day's activity
  // again and again can't farm points
  const rewardEasingOff = (e: MouseEvent<HTMLElement>) => {
    if (isToday) {
      awardPoints(
        POINTS_FOR.easingOff,
        e.currentTarget.getBoundingClientRect(),
        "for easing off",
      );
    }
  };

  return (
    <DropdownMenuPrimitive.Root modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Move activity"
          intent="secondary"
          size="icon"
          title="Move activity"
          variant="ghost"
        >
          <ArrowRight size={18} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent align="end">
          {canShiftLaterRepeats(activity) ? (
            <DropdownMenuLabel>Move just this one</DropdownMenuLabel>
          ) : null}
          <DropdownMenuItem
            onClick={(e) => {
              rewardEasingOff(e);
              handleMove(instance.id, tomorrow);
            }}
          >
            Tomorrow
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => {
              rewardEasingOff(e);
              handleMove(instance.id, dayAfter);
            }}
          >
            Day after tomorrow
          </DropdownMenuItem>
          {canShiftLaterRepeats(activity) ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>
                Move and shift later repeats
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={(e) => {
                  rewardEasingOff(e);
                  handleMove(instance.id, tomorrow, SHIFT_LATER_REPEATS);
                }}
              >
                Tomorrow onwards
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => {
                  rewardEasingOff(e);
                  handleMove(instance.id, dayAfter, SHIFT_LATER_REPEATS);
                }}
              >
                Day after tomorrow onwards
              </DropdownMenuItem>
            </>
          ) : null}
          {activity.repeatConfig ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Wait for the next repeat</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={(e) => {
                  rewardEasingOff(e);
                  skipActivity(instance.id);
                }}
              >
                Skip this time
              </DropdownMenuItem>
            </>
          ) : null}
          {onRemove && !activity.repeatConfig ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onRemove(instance.id)}>
                Return to unplanned
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuPrimitive.Root>
  );
}

// ─── Available Activity Card ──────────────────────────────────────────────────
// Used in AvailableActivitiesModal (unplanned activities list) and the ideas
// shelf, which adds the helpers and how long the idea has waited.

interface AvailableActivityCardProps {
  activity: Activity;
  onEdit: (activity: Activity) => void;
  onAdd?: (activityId: string) => void;
  onDelete?: (activityId: string) => void;
  dragHandleProps?: DragHandleProps;
  dragLabel?: string;
  showHelpers?: boolean;
  meta?: ReactNode;
}

export function AvailableActivityCard({
  activity,
  onEdit,
  onAdd,
  onDelete,
  dragHandleProps,
  dragLabel,
  showHelpers,
  meta,
}: AvailableActivityCardProps) {
  const { awardPoints } = usePoints();

  return (
    <Card>
      {dragHandleProps ? (
        <DragHandle
          {...dragHandleProps.listeners}
          {...dragHandleProps.attributes}
          aria-label={dragLabel ?? `Reorder activity: ${activity.title}`}
          ref={dragHandleProps.ref}
        >
          <GripVertical size={20} />
        </DragHandle>
      ) : null}
      <ActivityContent>
        <ActivityTitleRow>
          <ActivityTitle onClick={() => onEdit(activity)}>
            {activity.title}
          </ActivityTitle>
        </ActivityTitleRow>
        {activity.description ? (
          <ActivityDescription onClick={() => onEdit(activity)}>
            {activity.description}
          </ActivityDescription>
        ) : null}
        <EnergyBadges>
          <EnergyCostBadges activity={activity} />
          {meta}
        </EnergyBadges>
        {showHelpers ? <HelperList helpers={activity.helpers} /> : null}
      </ActivityContent>
      <Actions>
        {onDelete ? (
          <Button
            aria-label="Delete activity"
            intent="danger"
            onClick={() => onDelete(activity.id)}
            size="icon"
            title="Delete activity"
            variant="ghost"
          >
            <Trash2 size={18} />
          </Button>
        ) : null}
        {onAdd && !activity.repeatConfig ? (
          <Button
            aria-label="Add to day"
            onClick={(e) => {
              awardPoints(
                POINTS_FOR.planningActivity,
                e.currentTarget.getBoundingClientRect(),
                `for planning "${activity.title}"`,
              );
              onAdd(activity.id);
            }}
            size="icon"
            title="Add to day"
            variant="ghost"
          >
            <CopyPlus size={18} />
          </Button>
        ) : null}
      </Actions>
    </Card>
  );
}

// ─── Shared Styled Components ─────────────────────────────────────────────────

const DragHandle = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  margin-left: -14px;
  margin-right: -10px;
  color: light-dark(var(--color-grey-500), var(--color-grey-400));
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
    color: light-dark(var(--color-grey-700), var(--color-grey-200));
  }

  &:hover {
    color: light-dark(var(--color-grey-600), var(--color-grey-300));
  }
`;

const Card = styled.article<{
  $selected?: boolean;
  $completed?: boolean;
  $isProjected?: boolean;
}>`
  position: relative;
  isolation: isolate;
  background-color: light-dark(var(--color-grey-50), var(--color-grey-900));
  padding: 12px;
  border-radius: 6px;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  transition: transform 0.1s;

  ${({ $selected }) =>
    $selected &&
    css`
      border-color: var(--color-primary-400);
      border-style: solid;
    `}

  /* Projected (repeating, due) cards keep the plan's purple but go dashed,
     so they read as distinct from concrete in-plan cards. */
  ${({ $isProjected }) =>
    $isProjected &&
    css`
      border-style: dashed;
    `}

  ${({ $completed }) =>
    $completed &&
    css`
      background-color: light-dark(var(--color-grey-100), var(--color-grey-800));
      border-color: light-dark(var(--color-grey-300), var(--color-grey-700));
    `}

  &:has(${DragHandle}:hover) {
    transform: translateY(-1px);
    box-shadow: var(--elevation-sm);
  }
`;

const ActivityContent = styled.div<{ $completed?: boolean }>`
  flex: 1;
  /* Let long unbroken words wrap instead of pushing the actions off screen. */
  min-width: 0;
  overflow-wrap: anywhere;
  ${({ $completed }) =>
    $completed &&
    css`
      text-decoration: line-through;
      color: light-dark(var(--color-grey-700), var(--color-grey-300));
    `}
`;

const ActivityTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 0.25rem;
`;

const ActivityTitle = styled.button`
  font-weight: 500;
  cursor: pointer;
  transition: color 0.2s;
  background: none;
  border: none;
  padding: 0;
  text-align: left;
  font-family: inherit;
  font-size: inherit;
  color: inherit;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-600);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const FirstStep = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.4;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

const StartHint = styled.button`
  display: block;
  background: none;
  border: none;
  padding: 0;
  margin-bottom: 0.5rem;
  cursor: pointer;
  text-align: left;
  font-size: 0.8rem;
  color: light-dark(var(--color-primary-600), var(--color-primary-400));
  text-decoration: underline;
  text-underline-offset: 2px;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const ActivityDescription = styled.button`
  font-size: 0.8rem;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
  margin-bottom: 0.5rem;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.4;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-600);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

// Beside the title so repeating activities are easy to pick out at a glance
const RepeatMark = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  color: light-dark(var(--color-primary-700), var(--color-primary-400));
`;

const EnergyBadges = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

// Small and quiet so it's a cue for chaining activities, not another badge row
const Helpers = styled.p`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin: 6px 0 0;
  font-size: 0.7rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  svg {
    flex-shrink: 0;
  }
`;

const Helper = styled.span`
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px dashed light-dark(var(--color-grey-400), var(--color-grey-600));
`;

const Badge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 999px;
  background-color: ${({ $color }) => `${$color}30`};
  color: light-dark(var(--color-grey-800), var(--color-grey-100));
  border: 1px solid ${({ $color }) => `${$color}50`};
`;

const NoCostBadge = styled.span`
  display: inline-flex;
  align-items: center;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px dashed light-dark(var(--color-orange-700), var(--color-orange-300));
  color: light-dark(var(--color-orange-800), var(--color-orange-200));
`;

// On touch screens a tapped button keeps its hover background, which made
// the toggle look like it had a filled focus style. Leave it to the outline.
const CompletionButton = styled(Button)`
  @media (hover: none) {
    &&:hover:not(:disabled):not([aria-disabled="true"]) {
      background-color: transparent;
    }
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 4px;
`;

// Dropdown Styles
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuPortal = DropdownMenuPrimitive.Portal;

const DropdownMenuContent = styled(DropdownMenuPrimitive.Content)`
  min-width: 180px;
  background-color: light-dark(var(--surface), var(--color-grey-800));
  border-radius: 6px;
  padding: 5px;
  box-shadow: var(--elevation-md);
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  z-index: 50;
`;

const DropdownMenuItem = styled(DropdownMenuPrimitive.Item)`
  font-size: 0.875rem;
  line-height: 1;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  border-radius: 3px;
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  position: relative;
  user-select: none;
  outline: none;
  cursor: pointer;

  &[data-highlighted] {
    background-color: var(--color-primary-600);
    color: white;
  }
`;

const DropdownMenuLabel = styled(DropdownMenuPrimitive.Label)`
  font-size: 0.75rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
  padding: 4px 10px;
`;

const DropdownMenuSeparator = styled(DropdownMenuPrimitive.Separator)`
  height: 1px;
  background-color: light-dark(var(--color-grey-200), var(--color-grey-700));
  margin: 5px;
`;
