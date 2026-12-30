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
        <Options>
          {SCORES.map((score) => (
            <Option data-score key={score}>
              {radio(score)}
              {score}{" "}
              {descriptions[score] && <Unseen>{descriptions[score]}</Unseen>}
            </Option>
          ))}
        </Options>
        {/* Each radio already says its own description */}
        <Meanings aria-hidden="true">
          {descriptions.map(
            (text, score) =>
              text && (
                <li key={text}>
                  <b>{score}</b> {text}
                </li>
              ),
          )}
        </Meanings>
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
  margin-top: 8px;
  font-size: 0.9rem;

  fieldset {
    border: 0;
    min-width: 0;
  }

  legend {
    margin-bottom: 6px;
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

const Options = styled.div`
  display: flex;
  gap: 6px;

  select {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 4px 10px;
    border: 1px solid var(--color-grey-500);
    border-radius: 8px;
    font: inherit;
    background: light-dark(white, var(--color-grey-900));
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

  &[data-score] {
    padding: 0;
    border-radius: 50%;
    font-size: 1rem;
    font-weight: 600;
  }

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

const Meanings = styled.ul`
  margin-block: 8px;
  padding: 0;
  list-style: none;
  font-size: 0.85rem;
  line-height: 1.4;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  li {
    display: flex;
    gap: 6px;
  }

  b {
    flex: none;
    width: 0.8em;
  }
`;
