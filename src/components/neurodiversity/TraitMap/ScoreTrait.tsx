"use client";

import Link from "next/link";
import { styled } from "next-yak";
import { useId, useRef } from "react";
import { Button } from "@/components/Button";
import { QUERIES } from "@/lib/constants";
import {
  EFFECTS,
  type Effect,
  SCORES,
  type ScorableTrait,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";
import { DraftTag } from "./Tags";

interface ScoreTraitProps {
  trait: ScorableTrait;
  current?: TraitAnswer;
  onAnswer: (answer: TraitAnswer) => void;
}

/** One trait's questions: how much it applies, and how it affects you. */
export function ScoreTrait({ trait, current, onAnswer }: ScoreTraitProps) {
  const { version, low, mid, high } = trait.scale;
  const id = useId();
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const descriptions = [low, undefined, mid, undefined, high];

  const choose = (answer: TraitAnswer["answer"]) =>
    onAnswer({
      answer,
      scaleVersion: version,
      // Skipping a trait skips both questions
      ...(answer !== "skip" && current?.effect && { effect: current.effect }),
    });
  const radio = (answer: TraitAnswer["answer"]) => (
    <input
      checked={current?.answer === answer}
      name={id}
      onChange={() => choose(answer)}
      type="radio"
    />
  );

  return (
    <Trait>
      <fieldset aria-describedby={`${id}-about`} ref={fieldsetRef}>
        <legend>
          <h3>{trait.name}</h3>
          {trait.status === "draft" && <DraftTag />}
        </legend>
        <About>
          <span id={`${id}-about`}>{trait.subtitle}.</span>{" "}
          <Link
            aria-label={`Read more about ${trait.name}`}
            href={`/neurodiversity/trait-map/${trait.id}`}
          >
            Read more
          </Link>
        </About>
        {current && current.scaleVersion !== version && (
          <Changed>
            <p>
              These descriptions have changed since you answered. Does your
              answer still fit?
            </p>
            <Button
              intent="secondary"
              onClick={() => {
                onAnswer({ ...current, scaleVersion: version });
                // This button is about to go, so don't leave focus nowhere
                fieldsetRef.current
                  ?.querySelector<HTMLInputElement>("input:checked")
                  ?.focus();
              }}
              size="sm"
            >
              It still fits
            </Button>
          </Changed>
        )}
        <Scale>
          {SCORES.map((score) => (
            <Step data-score={score} key={score}>
              {radio(score)}
              <strong>{score}</strong>{" "}
              {descriptions[score] ? (
                <span>{descriptions[score]}</span>
              ) : (
                <Between>In between</Between>
              )}
            </Step>
          ))}
        </Scale>
        <Others>
          <Pill>{radio("not-sure")}Not sure</Pill>
          <Pill>{radio("skip")}Skip</Pill>
        </Others>
      </fieldset>
      {current && current.answer !== "skip" && (
        <EffectField>
          <label htmlFor={`${id}-effect`}>
            How does it affect you? (optional)
          </label>
          <select
            id={`${id}-effect`}
            onChange={({ target }) => {
              const { effect: _old, ...rest } = current;
              const effect = target.value as Effect | "";
              onAnswer(effect ? { ...rest, effect } : rest);
            }}
            value={current.effect ?? ""}
          >
            <option value="">No answer</option>
            {Object.entries(EFFECTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </EffectField>
      )}
    </Trait>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Trait = styled.div`
  padding-block: 24px;
  border-top: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));

  fieldset {
    border: 0;
    min-width: 0;
  }

  legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }

  h3 {
    font-size: 1.15rem;
    line-height: 1.4;
  }
`;

const About = styled.p`
  margin-bottom: 14px;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const Changed = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 14px;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.95rem;
  background: light-dark(var(--color-orange-100), var(--color-orange-950));
`;

/* A line that gets thicker as the trait applies more, like on its own page. */
const Scale = styled.div`
  display: grid;

  @media (${QUERIES.TABLET_UP}) {
    grid-template-columns: 3fr 1fr 3fr 1fr 3fr;
  }
`;

const Step = styled.label`
  --line: calc(2px + var(--score) * 2.5px);
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-height: 44px;
  padding: 10px 12px 10px calc(24px - var(--line));
  border-left: var(--line) solid light-dark(var(--color-primary-500), var(--color-primary-400));
  font-size: 0.95rem;
  line-height: 1.45;
  cursor: pointer;

  &[data-score="0"] {
    --score: 0;
  }
  &[data-score="1"] {
    --score: 1;
  }
  &[data-score="2"] {
    --score: 2;
  }
  &[data-score="3"] {
    --score: 3;
  }
  &[data-score="4"] {
    --score: 4;
  }

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  strong {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border: 1px solid var(--color-grey-500);
    border-radius: 50%;
    line-height: 28px;
    text-align: center;
    font-weight: 600;
  }

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-800));
  }

  &:has(input:checked) {
    background: light-dark(var(--color-primary-200), var(--color-primary-950));
    color: light-dark(var(--color-primary-800), var(--color-primary-200));
  }

  &:has(input:checked) strong {
    border-color: transparent;
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
    z-index: 1;
  }

  @media (forced-colors: active) {
    &:has(input:checked) {
      outline: 2px solid Highlight;
    }
  }

  @media (${QUERIES.TABLET_UP}) {
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: calc(24px - var(--line)) 10px 14px;
    border-left: 0;
    border-top: var(--line) solid light-dark(var(--color-primary-500), var(--color-primary-400));
    text-align: center;
  }
`;

/* There's no room for these words in the narrow columns, or need for them */
const Between = styled.span`
  color: light-dark(var(--color-grey-600), var(--color-grey-400));

  @media (${QUERIES.TABLET_UP}) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

const Others = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
`;

const Pill = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 4px 14px;
  border: 1px solid var(--color-grey-500);
  border-radius: 8px;
  font-size: 0.95rem;
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-800));
  }

  &:has(input:checked) {
    border-color: light-dark(var(--color-primary-700), var(--color-primary-300));
    background: light-dark(var(--color-primary-200), var(--color-primary-950));
    color: light-dark(var(--color-primary-800), var(--color-primary-200));
    font-weight: 600;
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

const EffectField = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  margin-top: 16px;
  font-size: 0.95rem;

  select {
    min-height: 44px;
    max-width: 100%;
    padding: 8px 12px;
    border: 1px solid var(--color-grey-500);
    border-radius: 8px;
    font: inherit;
    font-size: 1rem;
    background: light-dark(white, var(--color-grey-800));
    color: inherit;
  }

  select:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;
