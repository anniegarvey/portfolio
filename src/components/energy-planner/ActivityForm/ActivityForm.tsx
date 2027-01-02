"use client";

import { styled } from "next-yak";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/Select";
import { useActivityForm } from "@/hooks/useActivityForm";
import { QUERIES } from "@/lib/constants";
import type { Activity, RepeatUnit } from "@/lib/energy-planner/schema";
import { POINTS_FOR } from "@/lib/points/awards";
import { usePoints } from "@/lib/points/context";
import { TextArea, TextInput } from "../../Field/Field";
import { EnergyCostFields } from "../EnergyCostFields";
import { HelpersField } from "./HelpersField";
import { ReminderTimeField } from "./ReminderTimeField";

interface ActivityFormProps {
  initialData?: Activity;
  initialContext?: {
    date: string;
    zoneId?: string;
  };
  onClose?: () => void;
  // Called after a new one-off activity is successfully created with context
  onCreated?: () => void;
  // Called after any new activity is created, with the type of activity
  onCreatedWithType?: (type: "one-off" | "repeating") => void;
  focusRef?: React.RefObject<HTMLInputElement | null>;
  // Called when the suggestions dropdown opens or closes (create mode only)
  onSuggestionsChange?: (open: boolean) => void;
}

export function ActivityForm({
  initialData,
  initialContext,
  onClose,
  onCreated,
  onCreatedWithType,
  focusRef,
  onSuggestionsChange,
}: ActivityFormProps) {
  const {
    title,
    setTitle,
    description,
    setDescription,
    energyCost,
    setEnergyCost,
    isRepeating,
    setIsRepeating,
    frequency,
    setFrequency,
    unit,
    setUnit,
    nextDueDate,
    setNextDueDate,
    carryOver,
    setCarryOver,
    handleSubmit,
    formId,
    isLoading,
    zones,
    defaultZoneId,
    setDefaultZoneId,
    reminderTime,
    setReminderTime,
    firstStep,
    setFirstStep,
    helpers,
    setHelpers,
    helperOptions,
    suggestions,
    populateFromActivity,
  } = useActivityForm({
    initialData,
    initialContext,
    onClose,
    onCreated,
    onCreatedWithType,
  });

  const { awardPoints } = usePoints();
  const submitBtnRef = useRef<HTMLButtonElement>(null);

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [frequencyText, setFrequencyText] = useState(String(frequency));

  useEffect(() => {
    setFrequencyText(String(frequency));
  }, [frequency]);

  // Notify parent so it can intercept Escape before the dialog closes
  const notifySuggestionsChange = useEffectEvent(
    onSuggestionsChange ?? (() => {}),
  );
  useEffect(() => {
    notifySuggestionsChange?.(showSuggestions);
  }, [showSuggestions]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    setActiveIndex(-1);
    setShowSuggestions(true);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      populateFromActivity(suggestions[activeIndex]);
      setShowSuggestions(false);
      setActiveIndex(-1);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  const handleSuggestionSelect = (activity: Activity) => {
    populateFromActivity(activity);
    setShowSuggestions(false);
    setActiveIndex(-1);
  };

  const suggestionsOpen =
    !initialData && showSuggestions && suggestions.length > 0;
  const listboxId = `${formId}-suggestions`;
  const optionId = (activityId: string) => `${formId}-suggestion-${activityId}`;

  const wrappedSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    handleSubmit(e);
    if (!initialData && submitBtnRef.current) {
      awardPoints(
        POINTS_FOR.addingActivity,
        submitBtnRef.current.getBoundingClientRect(),
        "for adding an activity",
      );
    }
  };

  return (
    <Form onSubmit={wrappedSubmit}>
      <Field>
        <Label htmlFor={`${formId}-title`}>Activity Name</Label>
        <TitleWrapper>
          <WideInput
            aria-activedescendant={
              suggestionsOpen && activeIndex >= 0
                ? optionId(suggestions[activeIndex].id)
                : undefined
            }
            aria-autocomplete={!initialData ? "list" : undefined}
            aria-controls={suggestionsOpen ? listboxId : undefined}
            aria-expanded={!initialData ? suggestionsOpen : undefined}
            autoComplete="off"
            id={`${formId}-title`}
            onBlur={() => {
              // Delay so mousedown on a suggestion fires first
              setTimeout(() => setShowSuggestions(false), 150);
            }}
            onChange={handleTitleChange}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={!initialData ? handleTitleKeyDown : undefined}
            placeholder="e.g., Do Laundry"
            ref={focusRef}
            required
            role={!initialData ? "combobox" : undefined}
            value={title}
          />
          {suggestionsOpen && (
            <SuggestionsList id={listboxId} role="listbox">
              {suggestions.map((activity, index) => (
                <SuggestionItem
                  $isActive={index === activeIndex}
                  aria-selected={index === activeIndex}
                  id={optionId(activity.id)}
                  key={activity.id}
                  onMouseDown={() => handleSuggestionSelect(activity)}
                  role="option"
                >
                  {activity.title}
                </SuggestionItem>
              ))}
            </SuggestionsList>
          )}
        </TitleWrapper>
      </Field>

      <Field>
        <Label htmlFor={`${formId}-description`}>Description</Label>
        <LongText
          autoComplete="off"
          id={`${formId}-description`}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional details…"
          value={description}
        />
      </Field>

      <EnergyCostFields energyCost={energyCost} onChange={setEnergyCost} />

      <Field>
        <Label htmlFor={`${formId}-firstStep`}>First tiny step</Label>
        <WideInput
          aria-describedby={`${formId}-firstStep-hint`}
          autoComplete="off"
          id={`${formId}-firstStep`}
          onChange={(e) => setFirstStep(e.target.value)}
          placeholder="e.g., Open the laptop"
          value={firstStep}
        />
        <Hint id={`${formId}-firstStep-hint`}>
          The smallest thing that counts as starting. Doing just this is a win.
        </Hint>
      </Field>

      <Field>
        <HelpersField
          id={`${formId}-helpers`}
          onChange={setHelpers}
          options={helperOptions}
          value={helpers}
        />
      </Field>

      <Field>
        <Label htmlFor={`${formId}-defaultZoneId`}>Default Zone</Label>
        <Select
          onValueChange={(val) =>
            setDefaultZoneId(val === "none" ? undefined : val)
          }
          value={defaultZoneId || "none"}
        >
          <SelectTrigger
            aria-describedby={`${formId}-defaultZoneId-hint`}
            id={`${formId}-defaultZoneId`}
          >
            <SelectValue placeholder="Select a default zone..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            {zones.map((zone) => (
              <SelectItem key={zone.id} value={zone.id}>
                {zone.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Hint id={`${formId}-defaultZoneId-hint`}>
          Where it goes when you plan it from your list.
        </Hint>
      </Field>

      <Field>
        <ReminderTimeField
          id={`${formId}-reminderTime`}
          onChange={setReminderTime}
          value={reminderTime}
        />
      </Field>

      <Field>
        <CheckboxLabel>
          <CheckboxInput
            checked={isRepeating}
            onChange={(e) => setIsRepeating(e.target.checked)}
            type="checkbox"
          />
          Repeat this activity
        </CheckboxLabel>
      </Field>

      {isRepeating && (
        <RepeatConfigRow>
          <RepeatFrequency>
            <RepeatLabel>Every</RepeatLabel>
            <FrequencyInput
              aria-label="Frequency"
              data-testid="frequency-input"
              max={31}
              min={1}
              onBlur={() => {
                const parsed = parseInt(frequencyText, 10);
                if (Number.isNaN(parsed) || parsed < 1) {
                  setFrequency(1);
                  setFrequencyText("1");
                }
              }}
              onChange={(e) => {
                setFrequencyText(e.target.value);
                const parsed = parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed) && parsed >= 1) {
                  setFrequency(parsed);
                }
              }}
              type="number"
              value={frequencyText}
            />
            <Select
              onValueChange={(val: RepeatUnit) => setUnit(val)}
              value={unit}
            >
              <SelectTrigger aria-label="Repeat Unit">
                <SelectValue placeholder="Unit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="days">Days</SelectItem>
                <SelectItem value="weeks">Weeks</SelectItem>
                <SelectItem value="months">Months</SelectItem>
                <SelectItem value="years">Years</SelectItem>
              </SelectContent>
            </Select>
          </RepeatFrequency>
          <RepeatNextDate>
            <Label htmlFor={`${formId}-nextDueDate`}>Next:</Label>
            <FrequencyInput
              aria-label="Next Due Date"
              id={`${formId}-nextDueDate`}
              onChange={(e) => setNextDueDate(e.target.value)}
              style={{ width: "auto" }}
              type="date"
              value={nextDueDate}
            />
          </RepeatNextDate>
          <CarryOverField>
            <CheckboxLabel>
              <CheckboxInput
                aria-describedby={`${formId}-carryOver-hint`}
                checked={carryOver}
                onChange={(e) => setCarryOver(e.target.checked)}
                type="checkbox"
              />
              Carry over if missed
            </CheckboxLabel>
            <Hint id={`${formId}-carryOver-hint`}>
              A missed repeat waits with yesterday&apos;s leftovers instead of
              vanishing.
            </Hint>
          </CarryOverField>
        </RepeatConfigRow>
      )}

      <StickyBottom>
        <Button
          disabled={isLoading}
          fullWidth
          loading={isLoading}
          ref={submitBtnRef}
          type="submit"
        >
          {initialData ? "Update Activity" : "Add Activity"}
        </Button>
      </StickyBottom>
    </Form>
  );
}

const CheckboxLabel = styled.label`
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: var(--text-sm);
    font-weight: 500;
    cursor: pointer;
`;

const CheckboxInput = styled.input`
    width: 1.5rem;
    height: 1.5rem;
    accent-color: var(--color-primary-600);
    flex-shrink: 0;
    cursor: pointer;
`;

const RepeatConfigRow = styled.div`
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-left: 0;
    flex-wrap: wrap;

    @media (${QUERIES.PHONE_UP}) {
        padding-left: 1.5rem;
        gap: 0.75rem;
    }
`;

const RepeatFrequency = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
`;

const RepeatNextDate = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;

  @media (${QUERIES.PHONE_UP}) {
    margin-left: auto;
  }
`;

const FrequencyInput = styled(TextInput)`
  width: 5rem;
`;

const Form = styled.form`
    display: flex;
    flex-direction: column;
    gap: 1rem;
`;

const Field = styled.div`
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
`;

const Label = styled.label`
    text-transform: capitalize;
    font-size: var(--text-sm);
    font-weight: 500;
`;

const Hint = styled.p`
  margin: 0;
  font-size: var(--text-xs);
  color: var(--ink-muted);
`;

const TitleWrapper = styled.div`
  position: relative;
`;

const SuggestionsList = styled.ul`
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  z-index: 10;
  margin: 0;
  padding: 0.25rem 0;
  list-style: none;
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border: 1px solid var(--edge);
  border-radius: var(--radius-md);
  box-shadow: var(--elevation-md);
  max-height: 200px;
  overflow-y: auto;
`;

const SuggestionItem = styled.li<{ $isActive: boolean }>`
  padding: 0.4rem 0.5rem;
  cursor: pointer;
  font-size: var(--text-sm);
  background: ${({ $isActive }) =>
    $isActive
      ? "light-dark(var(--color-grey-100), var(--color-grey-800))"
      : "transparent"};

  &:hover {
    background: light-dark(var(--color-grey-100), var(--color-grey-800));
  }
`;

const WideInput = styled(TextInput)`
  width: 100%;
`;

const LongText = styled(TextArea)`
  min-height: 80px;
`;

const StickyBottom = styled.div`
  position: sticky;
  bottom: 0;
`;

const CarryOverField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex-basis: 100%;
`;

const RepeatLabel = styled.span`
  font-size: var(--text-sm);
  font-weight: 500;
`;
