import { styled } from "next-yak";

export const ChartCard = styled.div`
  background-color: light-dark(var(--surface), var(--tint-card));
  border: 1px solid var(--divider);
  border-radius: var(--radius-lg);
  padding: 16px 20px;
  color: var(--ink);
`;

export const ChartHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-bottom: 12px;
`;

export const MetricLabel = styled.h3`
  margin: 0;
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--ink);
`;

export const Stats = styled.div`
  display: flex;
  gap: 16px;
  font-size: var(--text-sm);
  color: var(--ink-quiet);

  strong {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--ink);
  }
`;

export const AxisDates = styled.div`
  display: flex;
  justify-content: space-between;
  padding-left: 4.5%;
  margin-top: 4px;
  font-size: var(--text-xs);
  color: var(--ink-quiet);
`;
