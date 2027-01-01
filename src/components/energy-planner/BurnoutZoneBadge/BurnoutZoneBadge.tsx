import { styled } from "next-yak";
import type { BurnoutZone } from "@/lib/wellness/schema";

const ZONE_NAMES: Record<BurnoutZone, string> = {
  green: "Green",
  amber: "Amber",
  red: "Red",
};

/** A traffic-light pill: coloured dot plus the zone's name, never colour alone. */
export function BurnoutZoneBadge({
  zone,
  children,
}: {
  zone: BurnoutZone;
  children?: React.ReactNode;
}) {
  return (
    <Badge data-zone={zone}>
      <Dot aria-hidden />
      {children ?? ZONE_NAMES[zone]}
    </Badge>
  );
}

const Badge = styled.span`
  --zone: var(--color-secondary-500);
  --zone-text: light-dark(var(--color-secondary-800), var(--color-secondary-200));
  --zone-bg: light-dark(var(--color-secondary-50), oklch(26% 0.05 144));

  &[data-zone="amber"] {
    --zone: var(--color-orange-500);
    --zone-text: light-dark(var(--color-orange-800), var(--color-orange-200));
    --zone-bg: light-dark(var(--color-orange-50), oklch(27% 0.06 50));
  }

  &[data-zone="red"] {
    --zone: var(--color-rose-500);
    --zone-text: light-dark(var(--color-rose-800), var(--color-rose-200));
    --zone-bg: light-dark(var(--color-rose-50), oklch(27% 0.07 16));
  }

  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px 2px 8px;
  border-radius: var(--radius-round);
  background-color: var(--zone-bg);
  color: var(--zone-text);
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
`;

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--zone);
`;
