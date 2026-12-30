"use client";

import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { useDriveSyncPaused } from "@/hooks/useDriveSyncPaused";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import {
  DEFAULT_FINISHED_LOOK,
  DEFAULT_SLIDER_START,
  FINISHED_LOOK_KEY,
  FINISHED_LOOKS,
  type FinishedLook,
  JOT_AUTOFOCUS_KEY,
  parseFinishedLook,
  parseSliderStart,
  SLIDER_START_KEY,
  SLIDER_START_OPTIONS,
} from "@/lib/energy-planner/preferences";
import { spoons } from "@/lib/energy-planner/spoons";
import {
  FINISHED_LOOK_ANCHOR,
  forgetTipsShown,
  HIDDEN_TIPS_KEY,
  parseHiddenTips,
  TIPS_KEY,
} from "@/lib/energy-planner/tips";
import { usePointsToast } from "@/lib/points/toastPreference";
import { DriveBackup } from "../DriveBackup";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { EnergyTypeManagerModal } from "../EnergyTypeManager";
import { HardToStartSettings } from "../HardToStartSettings";
import { WellnessConfigModal } from "../WellnessConfigModal";
import { ZoneManagerModal } from "../ZoneManagerModal";

const FINISHED_LOOK_LABELS: Record<FinishedLook, string> = {
  flower: "A flower grows",
  paint: "The colour soaks in",
  plain: "Just cross it out",
};

function hiddenTipsHint(count: number): string {
  if (count === 0) return "You haven't hidden any tips.";
  return count === 1 ? "You've hidden 1 tip." : `You've hidden ${count} tips.`;
}

type Dialog = "energy-types" | "zones" | "wellness" | null;

/** Everything about the planner that can behave differently, in one place. */
export function PlannerSettings() {
  const {
    energyTypes,
    zones,
    addZone,
    updateZone,
    removeZone,
    reorderZones,
    hardToStartSettings,
    setHardToStartSettings,
  } = useEnergyPlanner();
  const [open, setOpen] = useState<Dialog>(null);
  const [sliderStart, setSliderStart] = useLocalPreference(
    SLIDER_START_KEY,
    String(DEFAULT_SLIDER_START),
  );
  const [jotAutofocus, setJotAutofocus] = useLocalPreference(
    JOT_AUTOFOCUS_KEY,
    "on",
  );
  const [finishedLook, setFinishedLook] = useLocalPreference(
    FINISHED_LOOK_KEY,
    DEFAULT_FINISHED_LOOK,
  );
  const finishedLookId = useId();
  const finishedLookHintId = useId();
  const syncPaused = useDriveSyncPaused();
  const [pointsToast, setPointsToast] = usePointsToast();
  const pointsToastId = useId();
  const pointsToastHintId = useId();
  const sliderStartId = useId();
  const sliderStartHintId = useId();
  const [tips, setTips] = useLocalPreference(TIPS_KEY, "on");
  const tipsId = useId();
  const tipsHintId = useId();
  const [storedHiddenTips, setStoredHiddenTips] = useLocalPreference(
    HIDDEN_TIPS_KEY,
    "[]",
  );
  const hiddenTips = parseHiddenTips(storedHiddenTips);
  const jotId = useId();
  const jotHintId = useId();

  return (
    <Sections>
      <Section>
        <SectionTitle>Energy</SectionTitle>
        <Row>
          <RowText>
            <RowLabel>Energy types</RowLabel>
            <Types>
              {energyTypes.map((type) => (
                <Type key={type.id}>
                  <EnergyTypeIcon size={14} type={type} />
                  {type.label}
                </Type>
              ))}
            </Types>
          </RowText>
          <Button
            intent="secondary"
            onClick={() => setOpen("energy-types")}
            size="sm"
            variant="outline"
          >
            Edit energy types
          </Button>
        </Row>
        <Row>
          <RowText>
            <FieldLabel htmlFor={sliderStartId}>
              Where the sliders start
            </FieldLabel>
            <Hint id={sliderStartHintId}>
              Where today&apos;s first energy check starts before you move
              anything. 0 stops you being nudged towards a higher number than
              you feel.
            </Hint>
          </RowText>
          <Select
            aria-describedby={sliderStartHintId}
            id={sliderStartId}
            onChange={(e) => setSliderStart(e.target.value)}
            value={String(parseSliderStart(sliderStart))}
          >
            {SLIDER_START_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {spoons(n)}
              </option>
            ))}
          </Select>
        </Row>
        <Row>
          <RowText>
            <RowLabel>Zones</RowLabel>
            <Hint>{zones.map((z) => z.name).join(", ")}</Hint>
          </RowText>
          <Button
            intent="secondary"
            onClick={() => setOpen("zones")}
            size="sm"
            variant="outline"
          >
            Edit zones
          </Button>
        </Row>
      </Section>

      <Section>
        <SectionTitle>Planning</SectionTitle>
        <Row id={FINISHED_LOOK_ANCHOR}>
          <RowText>
            <FieldLabel htmlFor={finishedLookId}>
              When you finish an activity
            </FieldLabel>
            <Hint id={finishedLookHintId}>
              Flowers and colours come from the energy the activity takes.
            </Hint>
          </RowText>
          <Select
            aria-describedby={finishedLookHintId}
            id={finishedLookId}
            onChange={(e) => setFinishedLook(e.target.value)}
            value={parseFinishedLook(finishedLook)}
          >
            {FINISHED_LOOKS.map((look) => (
              <option key={look} value={look}>
                {FINISHED_LOOK_LABELS[look]}
              </option>
            ))}
          </Select>
        </Row>
        <Row>
          <RowText>
            <FieldLabel htmlFor={jotId}>
              Focus the jot box when the app opens
            </FieldLabel>
            <Hint id={jotHintId}>
              Only in the installed app, so you can jot an idea straight away.
            </Hint>
          </RowText>
          <Switch
            aria-describedby={jotHintId}
            checked={jotAutofocus !== "off"}
            id={jotId}
            onChange={(e) => setJotAutofocus(e.target.checked ? "on" : "off")}
            role="switch"
            type="checkbox"
          />
        </Row>
        <Row>
          <RowText>
            <FieldLabel htmlFor={pointsToastId}>
              Show a note each time you earn points
            </FieldLabel>
            <Hint id={pointsToastHintId}>
              The points still count with this off.
            </Hint>
          </RowText>
          <Switch
            aria-describedby={pointsToastHintId}
            checked={pointsToast}
            id={pointsToastId}
            onChange={(e) => setPointsToast(e.target.checked)}
            role="switch"
            type="checkbox"
          />
        </Row>
        <Row>
          <RowText>
            <FieldLabel htmlFor={tipsId}>Show tips</FieldLabel>
            <Hint id={tipsHintId}>
              A short tip when you check in on your energy. Tips about a feature
              show up to twice, and gentle reminders come back now and then.
            </Hint>
          </RowText>
          <Switch
            aria-describedby={tipsHintId}
            checked={tips !== "off"}
            id={tipsId}
            onChange={(e) => setTips(e.target.checked ? "on" : "off")}
            role="switch"
            type="checkbox"
          />
        </Row>
        <Row>
          <RowText>
            <RowLabel>Hidden tips</RowLabel>
            <Hint role="status">{hiddenTipsHint(hiddenTips.length)}</Hint>
          </RowText>
          <Button
            disabled={hiddenTips.length === 0}
            intent="secondary"
            onClick={() => {
              // Otherwise one already shown twice would stay away
              forgetTipsShown(hiddenTips);
              setStoredHiddenTips("[]");
            }}
            size="sm"
            variant="outline"
          >
            Bring back hidden tips
          </Button>
        </Row>
        <Row>
          <RowText>
            <RowLabel>Hard-to-start nudges</RowLabel>
            <HardToStartSettings
              onChange={setHardToStartSettings}
              settings={hardToStartSettings}
            />
          </RowText>
        </Row>
      </Section>

      <Section>
        <SectionTitle>Check-ins</SectionTitle>
        <Row>
          <RowText>
            <RowLabel>Wellness check and burnout check-in</RowLabel>
            <Hint>
              How often the wellness check comes round, what it asks, and an
              optional burnout check-in.
            </Hint>
          </RowText>
          <Button
            intent="secondary"
            onClick={() => setOpen("wellness")}
            size="sm"
            variant="outline"
          >
            Edit check-ins
          </Button>
        </Row>
      </Section>

      <Section>
        <SectionTitle>Data</SectionTitle>
        <Row>
          <RowText>
            <RowLabel>Backup, export and import</RowLabel>
            <Hint>
              Back up to your own Google Drive, or save a file you can import
              later.
            </Hint>
            {syncPaused && (
              <PausedNote>
                <PausedDot aria-hidden />
                Google Drive sync is paused. Open Backup and press Sync now to
                carry on.
              </PausedNote>
            )}
          </RowText>
          <DriveBackup />
        </Row>
      </Section>

      <EnergyTypeManagerModal
        isOpen={open === "energy-types"}
        onClose={() => setOpen(null)}
      />
      <ZoneManagerModal
        isOpen={open === "zones"}
        onAddZone={addZone}
        onClose={() => setOpen(null)}
        onRemoveZone={removeZone}
        onReorderZones={reorderZones}
        onUpdateZone={updateZone}
        zones={zones}
      />
      <WellnessConfigModal
        isOpen={open === "wellness"}
        onClose={() => setOpen(null)}
      />
    </Sections>
  );
}

const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-block: 16px 48px;
  max-width: 44rem;
`;

const Section = styled.section`
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 12px;
  overflow: visible;
`;

const SectionTitle = styled.h2`
  margin: 0;
  padding: 10px 16px;
  font-size: 1rem;
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border-radius: 12px 12px 0 0;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  scroll-margin-top: 96px;

  &:not(:last-child) {
    border-bottom: 1px solid
      light-dark(var(--color-grey-200), var(--color-grey-700));
  }
`;

const RowText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 16rem;
`;

const RowLabel = styled.span`
  font-weight: 500;
  font-size: 0.95rem;
`;

const FieldLabel = styled.label`
  font-weight: 500;
  font-size: 0.95rem;
`;

const Hint = styled.p`
  margin: 0;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const PausedNote = styled.p`
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 4px 0 0;
  font-size: 0.85rem;
  font-weight: 500;
`;

const PausedDot = styled.span`
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #d97706;
`;

const Types = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Type = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

const Select = styled.select`
  min-height: 44px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  background: transparent;
  color: inherit;
  font: inherit;
`;

const Switch = styled.input`
  width: 1.5rem;
  height: 1.5rem;
  accent-color: var(--color-primary-600);
  cursor: pointer;
`;
