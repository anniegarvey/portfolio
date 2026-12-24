import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ChevronDown, ChevronUp } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Toggletip } from "@/components/Toggletip";
import {
  formatReadingTime,
  getEnergyTypeDescription,
} from "../../../lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "../../../lib/energy-planner/context";
import type { EnergyTypeConfig } from "../../../lib/energy-planner/schema";
import { spoonsLine } from "../../../lib/energy-planner/spoons";
import { useStartingPace } from "../CapacityRecheck";
import { EnergyTypeIcon } from "../EnergyTypeIcon";

interface EnergyUsageTableProps {
  energyTypes: EnergyTypeConfig[];
  usage: Record<string, number>;
  dailyCapacity: Record<string, number>;
  onRecheck?: () => void;
}

/**
 * Each type's planned spoons against what was felt at the last check-in, on
 * a 0 to 100 bar. A row is the type's icon, which opens its name and
 * description, then the bar and the numbers. A one-line key opens for more.
 */
export function EnergyUsageTable({
  energyTypes,
  usage,
  dailyCapacity,
  onRecheck,
}: EnergyUsageTableProps) {
  const { capacityReadings } = useEnergyPlanner();
  const latest = capacityReadings.at(-1);
  const feltAt = latest ? formatReadingTime(latest.at) : null;

  return (
    <div>
      <Table>
        <VisuallyHidden asChild>
          <caption>Energy Usage vs Capacity</caption>
        </VisuallyHidden>
        <VisuallyHidden asChild>
          <thead>
            <tr>
              <th scope="col">Energy Type</th>
              <th scope="col">Spoons</th>
            </tr>
          </thead>
        </VisuallyHidden>
        <tbody>
          {energyTypes.map((type) => {
            const used = usage[type.id] || 0;
            const cap = dailyCapacity[type.id] || 0;
            const isOver = used > cap && cap > 0;
            // Both bars are on the same 0 to 100 scale
            const usagePercent = Math.min(used, 100);
            const capacityPercent = Math.min(cap, 100);
            const description = getEnergyTypeDescription(type);

            return (
              <Row key={type.id}>
                <Label>
                  <Toggletip
                    align="start"
                    content={
                      <TypeInfo>
                        <TypeName>{type.label}</TypeName>
                        {description ? <span>{description}</span> : null}
                        <TypeSpoons $isOver={isOver}>
                          {spoonsLine(used, cap, feltAt)}
                        </TypeSpoons>
                      </TypeInfo>
                    }
                    trigger={(props) => (
                      <IconButton
                        {...props}
                        aria-label={`About ${type.label}`}
                        title={type.label}
                        type="button"
                      >
                        <IconDisc $color={type.color}>
                          <EnergyTypeIcon size={18} type={type} />
                        </IconDisc>
                      </IconButton>
                    )}
                  />
                </Label>
                <Value>
                  <Track>
                    {/* What was felt: subtler, behind the plan */}
                    <CapacityFill
                      $color={type.color}
                      $percent={capacityPercent}
                    />
                    {/* What's planned: solid, on top */}
                    <Fill $color={type.color} $percent={usagePercent} />
                  </Track>
                  <Text $isOver={isOver}>
                    <span aria-hidden>
                      {used} / {cap}
                    </span>
                    <VisuallyHidden>
                      {used} of {cap} spoons
                    </VisuallyHidden>
                  </Text>
                </Value>
              </Row>
            );
          })}
        </tbody>
      </Table>
      <UsageKey feltAt={feltAt} onRecheck={onRecheck} />
    </div>
  );
}

function UsageKey({
  feltAt,
  onRecheck,
}: {
  feltAt: string | null;
  onRecheck?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const { start, recheckAt, sooner } = useStartingPace();

  return (
    <Key>
      <KeyLine>
        <KeyItems>
          <span>
            <Swatch $striped aria-hidden />
            {feltAt ? `Felt at ${feltAt}` : "Set for today"}
            {onRecheck ? (
              <>
                {" · "}
                <RecheckButton onClick={onRecheck} type="button">
                  {feltAt ? "Recheck" : "Change"}
                </RecheckButton>
              </>
            ) : null}
          </span>
          <span>
            <Swatch aria-hidden />
            Planned
          </span>
          <span>in spoons</span>
        </KeyItems>
        <MoreButton
          aria-controls={detailsId}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          type="button"
        >
          {open ? "Less" : "More"}
          {open ? (
            <ChevronUp aria-hidden size={14} />
          ) : (
            <ChevronDown aria-hidden size={14} />
          )}
        </MoreButton>
      </KeyLine>
      <KeyDetails hidden={!open} id={detailsId}>
        <p>
          <Swatch $striped aria-hidden /> <strong>Striped:</strong>{" "}
          {feltAt
            ? `the spoons you felt you had at your last check-in, ${feltAt}.`
            : "the spoons set for this day."}
        </p>
        <p>
          <Swatch aria-hidden /> <strong>Solid:</strong> the spoons you&apos;ve
          planned to use.
        </p>
        <p>
          The whole bar is 100 spoons, the most of that energy you could ever
          have in a day.
        </p>
        {start && recheckAt ? (
          <p>
            {formatReadingTime(start.at)} was a provisional starting pace. A
            recheck comes{" "}
            {sooner ? "after your first finished activity or " : ""}at{" "}
            {formatReadingTime(recheckAt.toISOString())}.
          </p>
        ) : null}
        <p>Tap an icon to see what that energy covers.</p>
      </KeyDetails>
    </Key>
  );
}

const Table = styled.table`
  isolation: isolate;
  width: 100%;
`;

const Row = styled.tr`
  display: flex;
  align-items: center;
  gap: 8px;

  &:not(:last-child) {
    margin-bottom: 2px;
  }
`;

const Label = styled.td`
  flex-shrink: 0;
`;

const IconButton = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  border-radius: 50%;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: -2px;
  }
`;

const IconDisc = styled.span<{ $color: string }>`
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: ${({ $color }) => $color};
  background: ${({ $color }) => `color-mix(in oklch, ${$color} 18%, transparent)`};

  button[aria-expanded="true"] > & {
    box-shadow: 0 0 0 2px ${({ $color }) => $color};
  }
`;

const TypeInfo = styled.span`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const TypeName = styled.strong`
  font-weight: 600;
`;

const TypeSpoons = styled.span<{ $isOver: boolean }>`
  font-weight: ${({ $isOver }) => ($isOver ? "600" : "400")};
  color: ${({ $isOver }) =>
    $isOver
      ? "light-dark(var(--color-orange-800), var(--color-orange-400))"
      : "inherit"};
`;

const Value = styled.td`
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
`;

const Track = styled.div`
  flex: 1;
  height: 14px;
  background-color: light-dark(var(--color-grey-200), var(--color-grey-800));
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  border-radius: 7px;
  position: relative;
  overflow: hidden;
`;

const Fill = styled.div<{ $color: string; $percent: number }>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
  transform: scaleX(${({ $percent }) => $percent / 100});
  transform-origin: left;
  background-color: ${({ $color }) => $color};
  border-radius: 7px;
  transition: transform 0.3s ease;
  z-index: 2;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const CapacityFill = styled.div<{ $color: string; $percent: number }>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: ${({ $percent }) => $percent}%;
  /* Diagonal stripes clearly distinguish capacity ceiling from solid usage */
  background-image: repeating-linear-gradient(
    -45deg,
    ${({ $color }) => $color} 0px,
    ${({ $color }) => $color} 3px,
    transparent 3px,
    transparent 8px
  );
  opacity: 0.55;
  border-radius: 7px;
  /* Animates width (the property that actually changes); the stripe
     geometry rules out a scaleX transform. */
  transition: width 0.3s ease;
  z-index: 1;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Text = styled.div<{ $isOver: boolean }>`
  min-width: 56px;
  text-align: right;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  font-weight: ${({ $isOver }) => ($isOver ? "700" : "500")};
  color: ${({ $isOver }) =>
    $isOver
      ? "light-dark(var(--color-orange-800), var(--color-orange-400))"
      : "light-dark(var(--color-grey-700), var(--color-grey-300))"};
`;

const Key = styled.div`
  margin-top: 6px;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const KeyLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const KeyItems = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;

  & > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
`;

const Swatch = styled.span<{ $striped?: boolean }>`
  display: inline-block;
  flex-shrink: 0;
  width: 18px;
  height: 10px;
  vertical-align: -1px;
  border-radius: 5px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  background: ${({ $striped }) =>
    $striped
      ? "repeating-linear-gradient(-45deg, light-dark(var(--color-grey-500), var(--color-grey-400)) 0 3px, transparent 3px 7px)"
      : "light-dark(var(--color-grey-500), var(--color-grey-400))"};
`;

// Sits in the key beside the time it changes, in place of a button at the top
const RecheckButton = styled.button`
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const MoreButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  margin: -12px 0;
  padding: 0 4px;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 500;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
  cursor: pointer;
  white-space: nowrap;
`;

const KeyDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 8px;
  line-height: 1.45;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  & p {
    margin: 0;
  }

  &[hidden] {
    display: none;
  }
`;
