import { styled } from "next-yak";

export const ChartCard = styled.div`
  background-color: light-dark(var(--surface), var(--tint-card));
  border: 1px solid var(--divider);
  border-radius: 12px;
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
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--ink);
`;

export const Stats = styled.div`
  display: flex;
  gap: 16px;
  font-size: 0.8rem;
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
  font-size: 0.75rem;
  color: var(--ink-quiet);
`;
