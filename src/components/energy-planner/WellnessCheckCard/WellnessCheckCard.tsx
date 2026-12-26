"use client";

import { Check, Settings, X } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { BurnoutSetupModal } from "@/components/energy-planner/BurnoutSetupModal";
import { POINTS_FOR } from "@/lib/points/awards";
import { usePoints } from "@/lib/points/context";
import { WARNING_SIGN_CATEGORIES } from "@/lib/wellness/burnout";
import { useWellnessCheck } from "@/lib/wellness/context";
import { isEntryFilled } from "@/lib/wellness/entry";
import type {
  BurnoutCheckIn,
  WellnessEntry,
  WellnessMetric,
  WellnessUnit,
} from "@/lib/wellness/schema";
import { RecoveryPlan } from "./RecoveryPlan";

interface WellnessCheckCardProps {
  onOpenConfig?: () => void;
  onOptOut?: () => void;
  initialEntry?: WellnessEntry;
  onSave?: () => void;
}

export function WellnessCheckCard({
  onOpenConfig,
  onOptOut,
  initialEntry,
  onSave,
}: WellnessCheckCardProps) {
  const { config, entries, saveEntry, amendEntry, disableCheck, saveConfig } =
    useWellnessCheck();
  const isFirstCheck = !initialEntry && entries.length === 0;
  const { awardPoints } = usePoints();
  const [ratings, setRatings] = useState<Record<string, number | null>>(() => {
    const base: Record<string, number | null> = Object.fromEntries(
      config.metrics.map((m) => [m.id, null]),
    );
    if (!initialEntry) return base;
    for (const m of initialEntry.metrics) {
      if (m.metricId in base) base[m.metricId] = m.value;
    }
    return base;
  });
  const [ticked, setTicked] = useState<string[]>(
    () => initialEntry?.burnout?.ticked.map((s) => s.id) ?? [],
  );
  const [note, setNote] = useState(() => initialEntry?.note ?? "");
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const noteId = useId();

  const burnout = config.burnout?.enabled ? config.burnout : undefined;
  const isFilled = isEntryFilled(ratings, note, Boolean(burnout));

  const handleSave = async () => {
    if (initialEntry) {
      await amendEntry(initialEntry.id, ratings, note.trim(), ticked);
      onSave?.();
    } else {
      await saveEntry(ratings, note.trim(), ticked);
    }
  };

  const handleOptOut = async () => {
    await disableCheck();
    onOptOut?.();
  };

  return (
    <Card aria-label="Wellness check">
      <CardHeader>
        <div>
          <CardTitle>Wellness check</CardTitle>
          <CardSubtitle>
            {isFirstCheck
              ? `A quick check of how you've been. It comes back ${describeFrequency(config.frequency, config.unit)}, and your answers make the trends on the Wellness page.`
              : "How have things been since your last check?"}
          </CardSubtitle>
        </div>
        <HeaderActions>
          {onOpenConfig && (
            <Button
              aria-label="Configure wellness check"
              intent="secondary"
              onClick={onOpenConfig}
              size="icon"
              variant="ghost"
            >
              <Settings size={16} />
            </Button>
          )}
          {/* Not while editing a saved check: turning checks off there has no undo */}
          {!initialEntry && (
            <Button
              aria-label="Turn off wellness checks"
              intent="secondary"
              onClick={handleOptOut}
              size="icon"
              variant="ghost"
            >
              <X size={16} />
            </Button>
          )}
        </HeaderActions>
      </CardHeader>

      <Metrics>
        {config.metrics.map((metric) => (
          <MetricRow key={metric.id}>
            <MetricLabel>{metric.label}</MetricLabel>
            <SegmentedControl aria-label={metric.label} role="group">
              {([1, 2, 3, 4, 5] as const).map((value) => (
                <SegmentButton
                  aria-label={getSegmentLabel(metric, value)}
                  aria-pressed={ratings[metric.id] === value}
                  key={value}
                  onClick={() =>
                    setRatings((prev) => ({ ...prev, [metric.id]: value }))
                  }
                  type="button"
                >
                  {value}
                </SegmentButton>
              ))}
            </SegmentedControl>
            {(metric.lowLabel || metric.highLabel) && (
              <ScaleEnds aria-hidden>
                <span>{metric.lowLabel}</span>
                <span>{metric.highLabel}</span>
              </ScaleEnds>
            )}
          </MetricRow>
        ))}
      </Metrics>

      {burnout && (
        <BurnoutSigns
          burnout={burnout}
          onToggle={(id) =>
            setTicked((prev) =>
              prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
            )
          }
          ticked={ticked}
        />
      )}

      <NoteField>
        <NoteLabel htmlFor={noteId}>
          Anything else? <Optional>(optional)</Optional>
        </NoteLabel>
        <NoteTextarea
          id={noteId}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How are you feeling?"
          rows={2}
          value={note}
        />
      </NoteField>

      <Footer>
        {!config.burnout && (
          <InviteButton onClick={() => setIsSetupOpen(true)} type="button">
            Add a burnout check-in
          </InviteButton>
        )}
        <Button
          disabled={!isFilled || isSaving}
          onClick={async (e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setIsSaving(true);
            try {
              await handleSave();
              if (!initialEntry)
                awardPoints(
                  POINTS_FOR.wellnessCheck,
                  rect,
                  "for your wellness check",
                );
            } finally {
              setIsSaving(false);
            }
          }}
        >
          Save
        </Button>
      </Footer>

      <BurnoutSetupModal
        isOpen={isSetupOpen}
        onClose={() => setIsSetupOpen(false)}
        onSave={(b) => saveConfig({ ...config, burnout: b })}
      />
    </Card>
  );
}

function describeFrequency(frequency: number, unit: WellnessUnit) {
  return frequency === 1
    ? `every ${unit.slice(0, -1)}`
    : `every ${frequency} ${unit}`;
}

function BurnoutSigns({
  burnout,
  ticked,
  onToggle,
}: {
  burnout: BurnoutCheckIn;
  ticked: string[];
  onToggle: (id: string) => void;
}) {
  const count = burnout.signs.filter((s) => ticked.includes(s.id)).length;

  return (
    <BurnoutSection aria-label="Burnout warning signs">
      <SectionHeader>
        <div>
          <SectionTitle>Burnout warning signs</SectionTitle>
          <SectionHint>Tick any you&apos;ve noticed lately.</SectionHint>
        </div>
        <Tally>
          {count} of {burnout.signs.length}
        </Tally>
      </SectionHeader>

      <Categories>
        {WARNING_SIGN_CATEGORIES.map(({ id, label }) => {
          const signs = burnout.signs.filter((s) => s.category === id);
          if (signs.length === 0) return null;
          return (
            <Category key={id}>
              <CategoryTitle>{label}</CategoryTitle>
              <Chips>
                {signs.map((sign) => (
                  <Chip key={sign.id}>
                    <ChipInput
                      checked={ticked.includes(sign.id)}
                      onChange={() => onToggle(sign.id)}
                      type="checkbox"
                    />
                    <ChipCheck aria-hidden>
                      <Check size={12} strokeWidth={3} />
                    </ChipCheck>
                    {sign.label}
                  </Chip>
                ))}
              </Chips>
            </Category>
          );
        })}
      </Categories>

      <RecoveryPlan burnout={burnout} tickedCount={count} />
    </BurnoutSection>
  );
}

function getSegmentLabel(
  metric: WellnessMetric,
  value: 1 | 2 | 3 | 4 | 5,
): string {
  if (value === 1 && metric.lowLabel) return `${value} – ${metric.lowLabel}`;
  if (value === 5 && metric.highLabel) return `${value} – ${metric.highLabel}`;
  return String(value);
}

const Card = styled.section`
  background-color: light-dark(var(--color-primary-50), var(--tint-card));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const CardHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin: -4px -8px -4px 0;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
`;

const CardTitle = styled.h3`
  font-size: 1.05rem;
  font-weight: 650;
  color: light-dark(var(--color-primary-800), var(--color-primary-100));
  margin: 0;
`;

const CardSubtitle = styled.p`
  margin: 2px 0 0;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Metrics = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const MetricRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const MetricLabel = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const SegmentedControl = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  max-width: 420px;
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: 10px;
  overflow: hidden;
  background-color: light-dark(var(--surface), var(--color-grey-900));
`;

const SegmentButton = styled.button`
  min-height: 44px;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  border: none;
  border-left: 1px solid
    light-dark(var(--color-primary-100), var(--color-primary-900));
  background: none;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;

  &:first-child {
    border-left: none;
  }

  &:hover {
    background-color: light-dark(
      var(--color-primary-100),
      var(--color-primary-900)
    );
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: -2px;
  }

  /* primary-600 in both themes: white text clears AA (5.88:1). */
  &[aria-pressed="true"] {
    background-color: var(--color-primary-600);
    color: white;
  }
`;

const ScaleEnds = styled.div`
  display: flex;
  justify-content: space-between;
  max-width: 420px;
  font-size: 0.75rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const BurnoutSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 20px;
  border-top: 1px solid light-dark(var(--color-primary-200), var(--color-primary-900));
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

const SectionTitle = styled.h4`
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const SectionHint = styled.p`
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Tally = styled.span`
  flex-shrink: 0;
  font-size: 0.8rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const Categories = styled.div`
  display: grid;
  gap: 16px;
`;

const Category = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CategoryTitle = styled.h5`
  margin: 0;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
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
  background-color: light-dark(var(--surface), var(--color-grey-900));
  font-size: 0.82rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;

  &:hover {
    border-color: light-dark(var(--color-primary-300), var(--color-primary-700));
  }

  &:has(input:checked) {
    background-color: light-dark(var(--color-primary-100), var(--tint-selected));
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

const NoteField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const NoteLabel = styled.label`
  font-size: 0.9rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

const Optional = styled.span`
  font-weight: 400;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const NoteTextarea = styled.textarea`
  width: 100%;
  padding: 10px 12px;
  font-size: 0.9rem;
  line-height: 1.4;
  border-radius: 8px;
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  background-color: light-dark(var(--surface), var(--color-grey-900));
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
  resize: vertical;
  font-family: inherit;
  box-sizing: border-box;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
`;

const InviteButton = styled.button`
  margin-right: auto;
  background: none;
  border: none;
  padding: 4px 0;
  font-family: inherit;
  font-size: 0.85rem;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;
