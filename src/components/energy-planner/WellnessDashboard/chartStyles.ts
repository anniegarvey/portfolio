import { styled } from "next-yak";

export const ChartCard = styled.div`
  background-color: light-dark(var(--surface), var(--tint-card));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  border-radius: 12px;
  padding: 16px 20px;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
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
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
`;

export const Stats = styled.div`
  display: flex;
  gap: 16px;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));

  strong {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: light-dark(var(--color-grey-800), var(--color-grey-100));
  }
`;

export const AxisDates = styled.div`
  display: flex;
  justify-content: space-between;
  padding-left: 4.5%;
  margin-top: 4px;
  font-size: 0.75rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
