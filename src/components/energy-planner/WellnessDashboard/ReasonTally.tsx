import { styled } from "next-yak";
import type { ReasonShift } from "@/lib/energy-planner/energyHistory";
import type { EnergyTypeConfig } from "@/lib/energy-planner/schema";
import { EnergyTypeIcon } from "../EnergyTypeIcon";
import { ChartCard, ChartHeader, MetricLabel } from "./chartStyles";

interface ReasonTallyProps {
  reasons: ReasonShift[];
  types: EnergyTypeConfig[];
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Which "what changed it" reasons go with bigger or smaller shifts */
export function ReasonTally({ reasons, types }: ReasonTallyProps) {
  if (reasons.length === 0) return null;
  const largest = Math.max(
    1,
    ...reasons.flatMap((r) =>
      types.map((t) => Math.abs(r.averageShift[t.id] ?? 0)),
    ),
  );
  return (
    <ChartCard>
      <ChartHeader>
        <MetricLabel>What changed it</MetricLabel>
      </ChartHeader>
      <Note>
        How far each energy type moved, on average, at a recheck that named the
        reason.
      </Note>
      <Scroll>
        <Table>
          <thead>
            <tr>
              <th scope="col">Reason</th>
              <NumHead scope="col">Times</NumHead>
              {types.map((t) => (
                <th key={t.id} scope="col">
                  <TypeHead>
                    <EnergyTypeIcon size={14} type={t} />
                    {t.label}
                  </TypeHead>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reasons.map((r) => (
              <tr key={r.reason}>
                <th scope="row">{r.reason}</th>
                <Num>{r.count}</Num>
                {types.map((t) => {
                  const shift = r.averageShift[t.id] ?? 0;
                  return (
                    <td key={t.id}>
                      <Shift>
                        <Bar
                          aria-hidden
                          style={{
                            width: `${(Math.abs(shift) / largest) * 3}rem`,
                            backgroundColor:
                              shift > 0 ? t.color : "var(--color-grey-500)",
                          }}
                        />
                        {signed(shift)}
                      </Shift>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </Scroll>
    </ChartCard>
  );
}

const Note = styled.p`
  margin: -4px 0 10px;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Scroll = styled.div`
  overflow-x: auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;

  th,
  td {
    padding: 6px 8px;
    text-align: left;
    border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
    white-space: nowrap;
  }

  thead th {
    font-weight: 600;
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
  }

  tbody th {
    font-weight: 400;
  }
`;

const Num = styled.td`
  text-align: right !important;
  font-variant-numeric: tabular-nums;
`;

const NumHead = styled.th`
  text-align: right !important;
`;

const Shift = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
`;

const Bar = styled.span`
  display: inline-block;
  height: 8px;
  border-radius: 4px;
`;

const TypeHead = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;
