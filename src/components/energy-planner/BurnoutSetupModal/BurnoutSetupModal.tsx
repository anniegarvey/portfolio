"use client";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Plus } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import {
  createBurnoutCheckIn,
  RECOVERY_LEVELS,
  WARNING_SIGN_CATEGORIES,
} from "@/lib/wellness/burnout";
import type {
  BurnoutCheckIn,
  WarningSignCategory,
} from "@/lib/wellness/schema";
import { IdeaList } from "./IdeaList";

type Step = "intro" | "daily" | "weekly" | "afterBurnout" | "signs";

interface BurnoutSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The saved check-in when editing; absent for first-time setup */
  initial?: BurnoutCheckIn;
  onSave: (burnout: BurnoutCheckIn) => void | Promise<void>;
}

export function BurnoutSetupModal({
  isOpen,
  onClose,
  initial,
  onSave,
}: BurnoutSetupModalProps) {
  return (
    <Modal
      description="Set up your recovery levels and the burnout warning signs to check for."
      isOpen={isOpen}
      onClose={onClose}
      title={initial ? "Burnout check-in" : "Set up a burnout check-in"}
    >
      {/* Dialog content mounts on open, so each opening starts a fresh draft */}
      <SetupFlow initial={initial} onClose={onClose} onSave={onSave} />
    </Modal>
  );
}

function SetupFlow({
  initial,
  onClose,
  onSave,
}: Omit<BurnoutSetupModalProps, "isOpen">) {
  const isEditing = Boolean(initial);
  const steps: Step[] = isEditing
    ? ["daily", "weekly", "afterBurnout", "signs"]
    : ["intro", "daily", "weekly", "afterBurnout", "signs"];
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<BurnoutCheckIn>(
    () => initial ?? createBurnoutCheckIn(),
  );
  const [isSaving, setIsSaving] = useState(false);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  const finish = async () => {
    setIsSaving(true);
    // Red has to sit above amber, or amber could never be reached
    const redAt = Math.max(draft.redAt, draft.amberAt + 1);
    await onSave({ ...draft, redAt, enabled: initial?.enabled ?? true });
    onClose();
  };

  return (
    <Container>
      <Progress>
        <VisuallyHidden>
          Step {stepIndex + 1} of {steps.length}
        </VisuallyHidden>
        {steps.map((s, i) => (
          <ProgressDot $done={i <= stepIndex} aria-hidden key={s} />
        ))}
      </Progress>

      {step === "intro" && <IntroStep />}
      {(step === "daily" || step === "weekly" || step === "afterBurnout") && (
        <LevelStep
          levelKey={step}
          onChange={(items) =>
            setDraft((d) => ({
              ...d,
              levels: { ...d.levels, [step]: items },
            }))
          }
          values={draft.levels[step]}
        />
      )}
      {step === "signs" && <SignsStep draft={draft} setDraft={setDraft} />}

      <Footer>
        {stepIndex > 0 ? (
          <Button
            intent="secondary"
            onClick={() => setStepIndex((i) => i - 1)}
            variant="outline"
          >
            Back
          </Button>
        ) : (
          <Button intent="secondary" onClick={onClose} variant="outline">
            Cancel
          </Button>
        )}
        {isLast ? (
          <Button disabled={isSaving} onClick={finish}>
            {isEditing ? "Save" : "Start checking in"}
          </Button>
        ) : (
          <Button onClick={() => setStepIndex((i) => i + 1)}>
            {step === "intro" ? "Get started" : "Next"}
          </Button>
        )}
      </Footer>
    </Container>
  );
}

function IntroStep() {
  return (
    <StepBody>
      <StepHeading>Catch burnout earlier</StepHeading>
      <Prose>
        Burnout isn&apos;t the same as being tired. It builds slowly, over weeks
        or months, and it&apos;s easy to only notice once you&apos;re at the
        bottom.
      </Prose>
      <Prose>
        With each wellness check you&apos;ll tick any warning signs you&apos;ve
        noticed. The count puts you in a green, amber or red zone, and the
        planner reminds you of the recovery plan that fits.
      </Prose>
      <Prose>
        First, write down what recovery looks like for you at three levels.
        There are examples to help if you&apos;re not sure where to start.
      </Prose>
    </StepBody>
  );
}

function LevelStep({
  levelKey,
  values,
  onChange,
}: {
  levelKey: "daily" | "weekly" | "afterBurnout";
  values: string[];
  onChange: (items: string[]) => void;
}) {
  const level = RECOVERY_LEVELS.find((l) => l.key === levelKey);
  /* v8 ignore next */
  if (!level) return null;
  const unusedExamples = level.examples.filter((e) => !values.includes(e));

  return (
    <StepBody>
      <div>
        <Eyebrow>Level {level.number}</Eyebrow>
        <StepHeading>{level.title}</StepHeading>
        <Prose>{level.summary}</Prose>
      </div>

      <IdeaList
        emptyText="Nothing here yet. Add your own, or pick an example below."
        items={values}
        label={`Your ${level.title.toLowerCase()} ideas`}
        onChange={onChange}
        placeholder="Add your own idea"
      />

      {unusedExamples.length > 0 && (
        <Examples>
          <ExamplesLabel>Need ideas? Tap one to add it</ExamplesLabel>
          <ExampleChips>
            {unusedExamples.map((example) => (
              <ExampleChip
                aria-label={`Add example: ${example}`}
                key={example}
                onClick={() => onChange([...values, example])}
                type="button"
              >
                <Plus aria-hidden size={12} />
                {example}
              </ExampleChip>
            ))}
          </ExampleChips>
        </Examples>
      )}
    </StepBody>
  );
}

function SignsStep({
  draft,
  setDraft,
}: {
  draft: BurnoutCheckIn;
  setDraft: (update: (d: BurnoutCheckIn) => BurnoutCheckIn) => void;
}) {
  const amberId = useId();
  const redId = useId();

  const setCategoryLabels = (
    category: WarningSignCategory,
    labels: string[],
  ) => {
    setDraft((d) => {
      const kept = d.signs.filter(
        (s) => s.category !== category || labels.includes(s.label),
      );
      const existing = new Set(
        kept.filter((s) => s.category === category).map((s) => s.label),
      );
      const added = labels
        .filter((l) => !existing.has(l))
        .map((label) => ({ id: uuidv4(), label, category }));
      return { ...d, signs: [...kept, ...added] };
    });
  };

  // Kept as text so the field can be cleared while typing a new number
  const [thresholdText, setThresholdText] = useState({
    amberAt: String(draft.amberAt),
    redAt: String(draft.redAt),
  });

  const setThreshold = (key: "amberAt" | "redAt", raw: string) => {
    setThresholdText((t) => ({ ...t, [key]: raw }));
    const value = Number.parseInt(raw, 10);
    if (value >= 1) setDraft((d) => ({ ...d, [key]: value }));
  };

  return (
    <StepBody>
      <div>
        <StepHeading>Your warning signs</StepHeading>
        <Prose>
          These come from a burnout early warning checklist. Remove any that
          don&apos;t fit you, and add signs of your own.
        </Prose>
      </div>

      {WARNING_SIGN_CATEGORIES.map(({ id, label }) => (
        <CategoryBlock key={id}>
          <CategoryHeading>{label}</CategoryHeading>
          <IdeaList
            items={draft.signs
              .filter((s) => s.category === id)
              .map((s) => s.label)}
            label={`${label} signs`}
            onChange={(labels) => setCategoryLabels(id, labels)}
            placeholder={`Add a ${label.toLowerCase()} sign`}
          />
        </CategoryBlock>
      ))}

      <CategoryBlock>
        <CategoryHeading>Traffic light</CategoryHeading>
        <Prose>How many ticked signs mean it&apos;s time to act?</Prose>
        <ThresholdRow>
          <ZoneSwatch $zone="amber" aria-hidden />
          <label htmlFor={amberId}>Amber from</label>
          <NumberInput
            id={amberId}
            min={1}
            onChange={(e) => setThreshold("amberAt", e.target.value)}
            type="number"
            value={thresholdText.amberAt}
          />
          <span>signs</span>
        </ThresholdRow>
        <ThresholdRow>
          <ZoneSwatch $zone="red" aria-hidden />
          <label htmlFor={redId}>Red from</label>
          <NumberInput
            id={redId}
            min={1}
            onChange={(e) => setThreshold("redAt", e.target.value)}
            type="number"
            value={thresholdText.redAt}
          />
          <span>signs</span>
        </ThresholdRow>
      </CategoryBlock>
    </StepBody>
  );
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Progress = styled.div`
  display: flex;
  gap: 6px;
`;

const ProgressDot = styled.span<{ $done: boolean }>`
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background-color: ${({ $done }) =>
    $done
      ? "var(--color-primary-500)"
      : "light-dark(var(--color-grey-200), var(--color-grey-700))"};
`;

const StepBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Eyebrow = styled.p`
  margin: 0 0 2px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: light-dark(var(--color-primary-600), var(--color-primary-300));
`;

const StepHeading = styled.h3`
  margin: 0 0 6px;
  font-size: 1.1rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-900), var(--color-grey-50));
`;

const Prose = styled.p`
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.5;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const Examples = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ExamplesLabel = styled.p`
  margin: 0;
  font-size: 0.8rem;
  font-weight: 500;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const ExampleChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const ExampleChip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  min-height: 32px;
  border-radius: 999px;
  border: 1px dashed light-dark(var(--color-primary-300), var(--color-primary-700));
  background: none;
  font-family: inherit;
  font-size: 0.8rem;
  color: light-dark(var(--color-primary-700), var(--color-primary-200));
  cursor: pointer;

  &:hover {
    border-style: solid;
    background-color: light-dark(var(--color-primary-50), var(--tint-hover));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const CategoryBlock = styled.section`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CategoryHeading = styled.h4`
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const ThresholdRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-200));
`;

const ZoneSwatch = styled.span<{ $zone: "amber" | "red" }>`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: ${({ $zone }) =>
    $zone === "amber" ? "var(--color-orange-400)" : "var(--color-rose-500)"};
`;

const NumberInput = styled.input`
  width: 64px;
  padding: 6px 8px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  border-radius: 6px;
  font-size: 0.9rem;
  text-align: center;
  background-color: light-dark(var(--surface), var(--color-grey-900));
  color: light-dark(var(--color-grey-900), var(--color-grey-100));

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }
`;

const Footer = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-top: 4px;
`;
