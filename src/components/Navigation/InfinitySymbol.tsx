import { useId } from "react";

/** The rainbow infinity, a symbol of neurodiversity. Decorative beside a label. */
export function InfinitySymbol({ width }: { width: number }) {
  const gradientId = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 58 32" width={width}>
      <defs>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={gradientId}
          x1="2"
          x2="56"
          y1="0"
          y2="0"
        >
          <stop stopColor="var(--color-rose-400)" />
          <stop offset="0.25" stopColor="var(--color-orange-400)" />
          <stop offset="0.5" stopColor="var(--color-secondary-400)" />
          <stop offset="0.75" stopColor="var(--color-teal-400)" />
          <stop offset="1" stopColor="var(--color-primary-400)" />
        </linearGradient>
      </defs>
      <path
        d="M29 16C23 7 19 4.5 15 4.5a11.5 11.5 0 0 0 0 23C19 27.5 23 25 29 16S39 4.5 43 4.5a11.5 11.5 0 0 1 0 23C39 27.5 35 25 29 16z"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeLinejoin="round"
        strokeWidth="6.5"
      />
    </svg>
  );
}
