"use client";

import { styled } from "next-yak";
import { useId } from "react";
import { useEnergyPlanner } from "../../../lib/energy-planner/context";
import type { EnergyCost } from "../../../lib/energy-planner/schema";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { EnergyTypeInfo } from "../EnergyTypeInfo";

interface EnergyCostFieldsProps {
  energyCost: EnergyCost;
  onChange: (cost: EnergyCost) => void;
}

export function EnergyCostFields({
  energyCost,
  onChange,
}: EnergyCostFieldsProps) {
  const idPrefix = useId();
  const { energyTypes } = useEnergyPlanner();

  return (
    <>
      <SectionTitle>Energy cost, in spoons</SectionTitle>
      <Hint>
        100 is the most of this energy you could ever have in a day. Most days
        you&apos;ll have less, and that&apos;s fine.
      </Hint>
      <Grid>
        {energyTypes.map((type) => (
          <Field key={type.id}>
            <LabelRow>
              <Label htmlFor={`${idPrefix}-${type.id}`}>
                <EnergyTypeIcon size={14} type={type} />
                {type.label}
              </Label>
              <EnergyTypeInfo type={type} />
            </LabelRow>
            <NumberInput
              id={`${idPrefix}-${type.id}`}
              max="100"
              min="0"
              onChange={(e) =>
                onChange({
                  ...energyCost,
                  [type.id]: Number(e.target.value),
                })
              }
              type="number"
              value={
                (energyCost[type.id] || 0) === 0 ? "" : energyCost[type.id]
              }
            />
          </Field>
        ))}
      </Grid>
    </>
  );
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.75rem;
`;

const SectionTitle = styled.div`
    font-size: 0.875rem;
    font-weight: bold;
    margin-top: 0.5rem;
    color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Hint = styled.p`
    margin: -0.25rem 0 0;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Field = styled.div`
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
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
    font-size: 0.875rem;
    font-weight: 500;
`;

const NumberInput = styled.input`
    padding: 0.5rem;
    border: 1px solid var(--color-grey-500);
    border-radius: 0.25rem;
    background: transparent;
    color: inherit;
`;
