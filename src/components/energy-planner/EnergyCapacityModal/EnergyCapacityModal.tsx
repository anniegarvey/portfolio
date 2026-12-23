"use client";

import { Check, Settings } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { formatDateForDisplay, isToday } from "@/lib/date";
import {
  CHANGE_REASONS,
  formatReadingTime,
  getSignalQuestions,
  MIN_MINUTES_BEFORE_RECHECK,
  RECHECK_AFTER_MINUTES,
} from "@/lib/energy-planner/capacityReadings";
import {
  DEFAULT_SLIDER_START,
  parseSliderStart,
  SLIDER_START_KEY,
} from "@/lib/energy-planner/preferences";
import type { EnergyCost } from "@/lib/energy-planner/schema";
import { spoons } from "@/lib/energy-planner/spoons";
import { POINTS_FOR } from "@/lib/points/awards";
import { useEnergyPlanner } from "../../../lib/energy-planner/context";
import { usePoints } from "../../../lib/points/context";
import { Modal } from "../../Modal";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { EnergyTypeInfo } from "../EnergyTypeInfo";
import { EnergyTypeManagerModal } from "../EnergyTypeManager";

type Mode = "start" | "recheck" | "plan";

interface EnergyCapacityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export function EnergyCapacityModal({
  isOpen,
  onClose,
  onCloseAutoFocus,
}: EnergyCapacityModalProps) {
  const { capacityReadings, currentDate } = useEnergyPlanner();

  // Today's first rating is a provisional starting pace; any later one is a
  // recheck. Other days just hold a planned capacity.
  const liveMode: Mode = !isToday(currentDate)
    ? "plan"
    : capacityReadings.length === 0
      ? "start"
      : "recheck";
  // Held from when the modal opened, so saving the starting pace doesn't
  // retitle the modal as a recheck while it closes
  const [mode, setMode] = useState<Mode>(liveMode);
  const [wasOpen, setWasOpen] = useState(false);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setMode(liveMode);
  }
  const start = capacityReadings[0];

  const { title, description } = {
    start: {
      title: "Starting pace",
      description:
        "What is true right now, and what's still uncertain? Choose a starting pace, not a forecast. First readings are often low; a recheck later shows how the day really is.",
    },
    recheck: {
      title: "Recheck your energy",
      description: `What have your body and brain shown you since ${start ? formatReadingTime(start.at) : "earlier"}? Update the plan, not your worth.`,
    },
    plan: {
      title: "Daily Energy Capacity",
      description: `Capacity for ${formatDateForDisplay(currentDate)}`,
    },
  }[mode];

  return (
    <Modal
      description={description}
      isOpen={isOpen}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      showDescription={true}
      title={title}
    >
      {isOpen && <CapacityForm mode={mode} onClose={onClose} />}
    </Modal>
  );
}

function CapacityForm({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const {
    dailyCapacity,
    setDailyCapacity,
    capacityReadings,
    recordCapacityReading,
    energyTypes,
  } = useEnergyPlanner();
  const { awardPoints } = usePoints();
  const [sliderStartSetting] = useLocalPreference(
    SLIDER_START_KEY,
    String(DEFAULT_SLIDER_START),
  );
  const sliderStart = parseSliderStart(sliderStartSetting);
  // Before today's first reading, the sliders sit where Settings says. At 0
  // the draft stays as stored, since saving explicit zeros would count as "no
  // capacity yet" and reopen the daily prompt
  const [draft, setDraft] = useState<EnergyCost>(() =>
    mode === "start" &&
    sliderStart > 0 &&
    !Object.values(dailyCapacity).some((v) => v > 0)
      ? Object.fromEntries(energyTypes.map((t) => [t.id, sliderStart]))
      : dailyCapacity,
  );
  const [changedBy, setChangedBy] = useState<string[]>([]);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const reasonsTitleId = useId();

  const start = mode === "recheck" ? capacityReadings[0] : undefined;

  const handleChange = (typeId: string, value: string) => {
    const numValue = Math.min(
      100,
      Math.max(0, Number.parseInt(value, 10) || 0),
    );
    setDraft({ ...draft, [typeId]: numValue });
  };

  const toggleReason = (reason: string) => {
    setChangedBy((prev) =>
      prev.includes(reason)
        ? prev.filter((r) => r !== reason)
        : [...prev, reason],
    );
  };

  const handleSave = (rect: DOMRect) => {
    if (mode === "plan") setDailyCapacity(draft);
    else recordCapacityReading(draft, changedBy);
    awardPoints(
      POINTS_FOR.checkingEnergy,
      rect,
      mode === "plan"
        ? "for setting your energy"
        : "for checking in on your energy",
    );
    onClose();
  };

  return (
    <Container>
      {mode === "start" && (
        <Provisional>
          Low is fine. This is a provisional reading, and the planner will offer
          a recheck after your first finished activity or{" "}
          {RECHECK_AFTER_MINUTES} minutes, though not within the first{" "}
          {MIN_MINUTES_BEFORE_RECHECK}.{" "}
          {sliderStart === 0
            ? "The sliders start at 0, so you're not nudged towards a higher number than you feel."
            : `The sliders start at ${spoons(sliderStart)}.`}{" "}
          <Link href="/energy-planner/settings">Change where they start</Link>
        </Provisional>
      )}

      <Grid>
        {energyTypes.map((type) => {
          const questions = getSignalQuestions(type);
          const earlier = start?.capacity[type.id];
          return (
            <InputGroup key={type.id}>
              <LabelRow>
                <Label htmlFor={`capacity-${type.id}`}>
                  <EnergyTypeIcon size={16} type={type} />
                  {type.label}
                </Label>
                <EnergyTypeInfo type={type} />
              </LabelRow>
              <Value>
                {earlier !== undefined && earlier !== draft[type.id] && (
                  <Earlier>was {earlier} · </Earlier>
                )}
                {spoons(draft[type.id] || 0)}
              </Value>
              <Input
                $energyColor={type.color}
                id={`capacity-${type.id}`}
                max="100"
                min="0"
                onChange={(e) => handleChange(type.id, e.target.value)}
                type="range"
                value={draft[type.id] || 0}
              />
              {questions.length > 0 && mode !== "plan" && (
                <Signals>
                  <SignalsSummary>Not sure? Notice signals</SignalsSummary>
                  <SignalList>
                    {questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </SignalList>
                </Signals>
              )}
            </InputGroup>
          );
        })}
      </Grid>

      {mode === "recheck" && (
        <Reasons aria-labelledby={reasonsTitleId} role="group">
          <ReasonsTitle id={reasonsTitleId}>
            What changed it? <Optional>(optional)</Optional>
          </ReasonsTitle>
          <Chips>
            {CHANGE_REASONS.map((reason) => (
              <Chip key={reason}>
                <ChipInput
                  checked={changedBy.includes(reason)}
                  onChange={() => toggleReason(reason)}
                  type="checkbox"
                />
                <ChipCheck aria-hidden>
                  <Check size={14} />
                </ChipCheck>
                {reason}
              </Chip>
            ))}
          </Chips>
        </Reasons>
      )}

      {mode !== "plan" && (
        <Critic>
          <SignalsSummary>Hearing a critic?</SignalsSummary>
          <CriticBody>
            <p>
              A <strong>signal</strong> says what is true now: &ldquo;Executive
              energy is low right now.&rdquo;
            </p>
            <p>
              A <strong>verdict</strong> turns it into who you are: &ldquo;Low
              executive energy means I&apos;m unreliable.&rdquo;
            </p>
            <p>
              Signals help you adapt. If a thought is a verdict, try saying it
              as a plain observation instead.
            </p>
          </CriticBody>
        </Critic>
      )}

      <Footer>
        <Button
          fullWidth
          intent="secondary"
          leftIcon={<Settings size={16} />}
          onClick={() => setIsManagerOpen(true)}
          variant="outline"
        >
          Manage Energy Types
        </Button>
        <Button
          fullWidth
          onClick={(e) => handleSave(e.currentTarget.getBoundingClientRect())}
        >
          {mode === "start"
            ? "Save starting pace"
            : mode === "recheck"
              ? "Save recheck"
              : "Save"}
        </Button>
      </Footer>

      {isManagerOpen && (
        <EnergyTypeManagerModal
          isOpen={isManagerOpen}
          onClose={() => setIsManagerOpen(false)}
        />
      )}
    </Container>
  );
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Provisional = styled.p`
  margin: -8px 0 0;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.85rem;
  line-height: 1.45;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-100), var(--color-primary-900));
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }
`;

const Grid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const InputGroup = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 8px;
`;

const LabelRow = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const Label = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-transform: capitalize;
  font-weight: 500;
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const Value = styled.span`
  font-size: 0.875rem;
  text-align: right;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-500), var(--color-grey-400));
`;

const Earlier = styled.span`
  font-weight: 400;
  color: var(--color-grey-500);
`;

const Input = styled.input<{ $energyColor: string }>`
  width: 100%;
  accent-color: ${({ $energyColor }) => $energyColor};
  grid-column: 1 / span 2;
  margin-top: 4px;
`;

const Signals = styled.details`
  grid-column: 1 / span 2;
  font-size: 0.82rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const SignalsSummary = styled.summary`
  cursor: pointer;
  width: fit-content;
  font-size: 0.82rem;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const SignalList = styled.ul`
  margin: 6px 0 0;
  padding-left: 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
  line-height: 1.4;
`;

const Reasons = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ReasonsTitle = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const Optional = styled.span`
  font-weight: 400;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const ChipCheck = styled.span`
  display: none;
`;

const Chip = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  min-height: 34px;
  border-radius: 999px;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  background-color: light-dark(white, var(--color-grey-900));
  font-size: 0.82rem;
  line-height: 1.25;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;

  &:hover {
    border-color: light-dark(var(--color-primary-300), var(--color-primary-700));
  }

  &:has(input:checked) {
    background-color: light-dark(var(--color-primary-100), oklch(30% 0.09 292));
    border-color: light-dark(var(--color-primary-400), var(--color-primary-500));
    color: light-dark(var(--color-primary-900), var(--color-primary-50));
  }

  &:has(input:checked) ${ChipCheck} {
    display: inline-flex;
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const ChipInput = styled.input`
  position: absolute;
  opacity: 0;
  inset: 0;
  margin: 0;
  cursor: pointer;
`;

const Critic = styled.details`
  font-size: 0.85rem;
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  padding-top: 16px;
`;

const CriticBody = styled.div`
  margin-top: 8px;
  line-height: 1.45;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  & p {
    margin: 0 0 6px;
  }
`;

const Footer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
`;
