import { css, keyframes, styled } from "next-yak";
import type { CSSProperties } from "react";
import { flowerKind } from "./finishColours";

const colourVar = (colour: string) => ({ "--colour": colour }) as CSSProperties;

const petals = (count: number, petal: { rx: number; ry: number; y: number }) =>
  Array.from({ length: count }, (_, i) => (i * 360) / count).map((angle) => (
    <ellipse
      cx="29"
      cy={petal.y}
      key={angle}
      rx={petal.rx}
      ry={petal.ry}
      transform={`rotate(${angle} 29 26)`}
    />
  ));

const FLOWERS = [
  {
    name: "daisy",
    stem: "M29 78Q25 54 29 30",
    head: (
      <>
        <g fill="var(--colour)">{petals(9, { rx: 3.6, ry: 8, y: 17 })}</g>
        <circle cx="29" cy="26" fill="#fcd34d" r="5.5" />
        <circle cx="30.5" cy="27.5" fill="#f0b429" r="3" />
      </>
    ),
  },
  {
    name: "tulip",
    stem: "M29 78Q33 54 29 30",
    head: (
      <>
        <path
          d="M17 14q6 3 6 8q1-10 6-13q5 3 6 13q0-5 6-8q3 20-12 22q-15-2-12-22z"
          fill="var(--colour)"
        />
        <path
          d="M29 9q6 5 6 15q-1 9-6 12q-5-3-6-12q0-10 6-15z"
          fill="white"
          opacity="0.28"
        />
      </>
    ),
  },
  {
    name: "blossom",
    stem: "M29 78Q27 54 29 30",
    head: (
      <>
        <g fill="var(--colour)">{petals(5, { rx: 7.5, ry: 8.5, y: 18 })}</g>
        <g fill="white" opacity="0.44">
          {petals(5, { rx: 2, ry: 5, y: 20 })}
        </g>
        <circle cx="29" cy="26" fill="#fde68a" r="4" />
      </>
    ),
  },
];

interface FinishedFlowerProps {
  activityId: string;
  colour: string;
  /** Grow it now, rather than showing it already in bloom. */
  animate: boolean;
}

/** A flower in the space the move button leaves on a finished card. */
export function FinishedFlower({
  activityId,
  colour,
  animate,
}: FinishedFlowerProps) {
  const flower = FLOWERS[flowerKind(activityId, FLOWERS.length)];
  return (
    <FlowerSpace aria-hidden="true" data-finished-look="flower">
      <Flower $animate={animate} style={colourVar(colour)} viewBox="0 0 58 78">
        <g data-part="plant">
          <path d={flower.stem} data-part="stem" pathLength={1} />
          <path d="M28 64Q14 64 11 52Q25 51 28 64z" data-part="left-leaf" />
          <path d="M29 57Q31 45 44 45Q43 57 29 57z" data-part="right-leaf" />
          <g data-part="head">{flower.head}</g>
        </g>
      </Flower>
    </FlowerSpace>
  );
}

interface FinishedPaintProps {
  /** Most-used energy first, as `finishColours` gives them. */
  colours: string[];
  /** Spread it now, rather than showing it already dry. */
  animate: boolean;
}

// Where each colour starts and stops being solid, from the tick outwards, as
// percentages of the pool. The most-used energy always covers the most.
const BANDS = [
  ["0 72%"],
  ["0 28%", "44% 72%"],
  ["0 14%", "22% 32%", "46% 72%"],
];

function poolOf(colours: string[]): string {
  const used = colours.slice(0, BANDS.length);
  const bands = BANDS[used.length - 1];
  const stops = used.toReversed().map((colour, i) => `${colour} ${bands[i]}`);
  return `radial-gradient(circle closest-side, ${stops.join(", ")}, transparent)`;
}

/** The activity's energy colours, soaked into a finished card. */
export function FinishedPaint({ colours, animate }: FinishedPaintProps) {
  return (
    <Paint aria-hidden="true" data-finished-look="paint">
      <Pool $animate={animate} style={{ background: poolOf(colours) }} />
    </Paint>
  );
}

const draw = keyframes`
  from { stroke-dashoffset: 1; }
`;

const unfurl = keyframes`
  from { transform: scale(0); }
`;

const bloom = keyframes`
  from { transform: scale(0) rotate(-50deg); }
`;

const sway = keyframes`
  25% { transform: rotate(4deg); }
  60% { transform: rotate(-3deg); }
`;

// As wide as the move button it takes over from, so the title keeps its width
// and the card its height
const FlowerSpace = styled.span`
  position: relative;
  flex: none;
  align-self: stretch;
  width: 44px;
  margin-block: -12px;
  pointer-events: none;
`;

const Flower = styled.svg<{ $animate: boolean }>`
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 58px;
  height: 78px;
  margin-left: -29px;

  [data-part="plant"] {
    transform-origin: 29px 78px;
  }

  [data-part="stem"] {
    fill: none;
    stroke: light-dark(#3f8f4f, #7cc98a);
    stroke-width: 2.6;
    stroke-dasharray: 1;
  }

  [data-part$="leaf"] {
    fill: light-dark(#3f8f4f, #7cc98a);
  }

  [data-part="left-leaf"] {
    transform-origin: 28px 64px;
  }

  [data-part="right-leaf"] {
    transform-origin: 29px 57px;
  }

  [data-part="head"] {
    transform-origin: 29px 26px;
  }

  ${({ $animate }) =>
    $animate &&
    css`
      @media (prefers-reduced-motion: no-preference) {
        [data-part="stem"] {
          animation: ${draw} 0.6s ease-out backwards;
        }

        [data-part$="leaf"] {
          animation: ${unfurl} 0.4s 0.4s ease-out backwards;
        }

        [data-part="head"] {
          animation: ${bloom} 0.7s 0.55s cubic-bezier(0.3, 1.5, 0.5, 1)
            backwards;
        }

        [data-part="plant"] {
          animation: ${sway} 1.6s 1.1s ease-in-out;
        }
      }
    `}
`;

const soak = keyframes`
  0% {
    transform: scale(0);
    opacity: 0.85;
  }
  55% { opacity: 0.5; }
`;

// Fills the card behind its contents, and clips the pools to its corners
const Paint = styled.span`
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  /* The card's corners, less its 1px border */
  border-radius: calc(var(--radius-lg) - 1px);
  pointer-events: none;
`;

// A circle centred on the tick, big enough to cover the card
const Pool = styled.span<{ $animate: boolean }>`
  position: absolute;
  top: 50%;
  right: calc(34px - 130%);
  width: 260%;
  aspect-ratio: 1;
  margin-top: -130%;
  border-radius: 50%;
  opacity: 0.18;

  ${({ $animate }) =>
    $animate &&
    css`
      @media (prefers-reduced-motion: no-preference) {
        animation: ${soak} 1.5s cubic-bezier(0.2, 0.6, 0.3, 1) backwards;
      }
    `}
`;
