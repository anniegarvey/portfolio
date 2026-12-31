"use client";

import { styled } from "next-yak";
import { useId, useRef } from "react";
import {
  EFFECTS,
  type Effect,
  SCORES,
  type ScorableTrait,
  type TraitAnswer,
  withEffect,
  withScore,
} from "@/lib/neurodiversity/traitMap/myMap";
import { ScaleChanged } from "./ScaleChanged";

interface ScorePickerProps {
  trait: ScorableTrait;
  current?: TraitAnswer;
  onAnswer: (answer: TraitAnswer) => void;
}

/** The same questions as ScoreTrait, small enough to sit over the stars. */
export function ScorePicker({ trait, current, onAnswer }: ScorePickerProps) {
  const { version, low, mid, high } = trait.scale;
  const id = useId();
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const descriptions = [low, undefined, mid, undefined, high];

  const radio = (answer: TraitAnswer["answer"]) => (
    <input
      checked={current?.answer === answer}
      name={id}
      onChange={() => onAnswer(withScore(current, answer, version))}
      type="radio"
    />
  );

  return (
    <Picker>
      <fieldset ref={fieldsetRef}>
        <legend>How much does it apply to you?</legend>
        {current && current.scaleVersion !== version && (
          <ScaleChanged
            fieldsetRef={fieldsetRef}
            onKeep={() => onAnswer({ ...current, scaleVersion: version })}
          />
        )}
        <Scale>
          {SCORES.map((score) => (
            <Step key={score}>
              {radio(score)}
              <strong>{score}</strong>{" "}
              {descriptions[score] ? (
                <span>{descriptions[score]}</span>
              ) : (
                <Unseen>In between</Unseen>
              )}
            </Step>
          ))}
        </Scale>
        <Options>
          <Option>{radio("not-sure")}Not sure</Option>
          <Option>{radio("skip")}Skip</Option>
          {current && current.answer !== "skip" && (
            <select
              aria-label="How does it affect you? (optional)"
              onChange={({ target }) =>
                onAnswer(withEffect(current, target.value as Effect | ""))
              }
              value={current.effect ?? ""}
            >
              <option value="">Effect on you?</option>
              {Object.entries(EFFECTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Options>
      </fieldset>
    </Picker>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Picker = styled.div`
  margin-top: 14px;
  font-size: 0.9rem;

  fieldset {
    border: 0;
    min-width: 0;
  }

  legend {
    margin-bottom: 8px;
    font-weight: 600;
  }
`;

const Unseen = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/* Looks like a slider that fills from the top, but each step is a radio button:
   easier to use, and nothing is chosen until the visitor chooses it */
const Scale = styled.div`
  display: grid;
`;

const Step = styled.label`
  --track: light-dark(var(--color-grey-300), var(--color-grey-600));
  --filled: light-dark(var(--color-primary-500), var(--color-primary-400));
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 32px;
  padding: 0 8px 0 4px;
  border-radius: 8px;
  line-height: 1.4;
  cursor: pointer;

  /* The track, above and below the middle of this number */
  &:not(:first-child)::before,
  &:not(:last-child)::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 50%;
    left: 15px;
    width: 6px;
    background: var(--track);
  }

  &:not(:last-child)::after {
    top: 50%;
    bottom: 0;
  }

  &:has(input:checked)::before,
  &:has(~ label input:checked)::before,
  &:has(~ label input:checked)::after {
    background: var(--filled);
  }

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  strong {
    position: relative;
    z-index: 1;
    flex: none;
    width: 28px;
    height: 28px;
    border: 2px solid var(--track);
    border-radius: 50%;
    line-height: 24px;
    text-align: center;
    font-weight: 600;
    background: light-dark(var(--surface), var(--color-grey-800));
  }

  span {
    padding-block: 4px;
  }

  &:has(~ label input:checked) strong {
    border-color: var(--filled);
  }

  &:hover strong {
    background: light-dark(var(--color-primary-100), var(--color-grey-700));
  }

  &:has(input:checked) strong {
    border-color: transparent;
    outline: 3px solid light-dark(var(--color-primary-200), var(--color-primary-800));
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
  }

  @media (forced-colors: active) {
    &:has(input:checked) strong {
      outline-color: Highlight;
    }
  }
`;

const Options = styled.div`
  display: flex;
  gap: 8px;
  margin-block: 14px 2px;

  select {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 4px 10px;
    border: 1px solid var(--color-grey-500);
    border-radius: 8px;
    font: inherit;
    background: light-dark(var(--surface), var(--color-grey-900));
    color: inherit;
  }

  select:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const Option = styled.label`
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 4px 12px;
  border: 1px solid var(--color-grey-500);
  border-radius: 8px;
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-700));
  }

  &:has(input:checked) {
    border-color: transparent;
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }

  @media (forced-colors: active) {
    &:has(input:checked) {
      outline: 2px solid Highlight;
    }
  }
`;
