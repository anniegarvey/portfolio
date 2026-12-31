import { EFFECTS, type Effect } from "@/lib/neurodiversity/traitMap/myMap";

const HELPS = "light-dark(var(--color-teal-700), var(--color-teal-300))";
const HARD = "light-dark(var(--color-orange-700), var(--color-orange-300))";
const PAPER = "light-dark(var(--surface), var(--color-grey-900))";

/** How a trait affects someone, by shape as well as colour. Goes in an SVG. */
export function EffectMark({ effect, r }: { effect?: Effect; r: number }) {
  switch (effect) {
    case "helps":
      return <circle r={r} style={{ fill: HELPS, stroke: PAPER }} />;
    case "hard":
      return (
        <circle
          r={r - 1}
          strokeWidth={2.6}
          style={{ fill: PAPER, stroke: HARD }}
        />
      );
    case "both":
      return (
        <>
          <circle
            r={r - 1}
            strokeWidth={2}
            style={{ fill: PAPER, stroke: HARD }}
          />
          <path
            d={`M0 ${-r}a${r} ${r} 0 0 0 0 ${2 * r}z`}
            style={{ fill: HELPS }}
          />
        </>
      );
    case "depends":
      return (
        <rect
          height={r * 1.5}
          strokeWidth={2}
          style={{ fill: PAPER, stroke: "currentcolor" }}
          transform="rotate(45)"
          width={r * 1.5}
          x={-r * 0.75}
          y={-r * 0.75}
        />
      );
    default:
      return null;
  }
}

const MARKED: Effect[] = ["helps", "hard", "both", "depends"];

/** What each mark means. */
export function EffectKey() {
  return (
    <ul>
      {MARKED.map((effect) => (
        <li key={effect}>
          <svg
            aria-hidden="true"
            height="20"
            viewBox="-10 -10 20 20"
            width="20"
          >
            <EffectMark effect={effect} r={8} />
          </svg>
          {EFFECTS[effect]}
        </li>
      ))}
    </ul>
  );
}
