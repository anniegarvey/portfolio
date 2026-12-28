import { keyframes, styled } from "next-yak";
import type { AnimalId } from "@/lib/meadowmere/schema";

// ─── Movement ───────────────────────────────────────────────────────────────────

const blink = keyframes`
  0%, 94%, 100% { transform: scaleY(1); }
  97%           { transform: scaleY(0.1); }
`;

const Blink = styled.g`
  transform-box: fill-box;
  transform-origin: center;
  animation: ${blink} 5.4s infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const peck = keyframes`
  0%, 55%, 100% { rotate: 0deg; }
  62%, 74%      { rotate: 26deg; }
  68%, 80%      { rotate: 8deg; }
`;

/** Tips forward from the feet, twice, then has a think about it. */
const Peck = styled.g`
  transform-box: fill-box;
  transform-origin: 50% 90%;
  animation: ${peck} 4.2s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const wag = keyframes`
  0%, 100% { transform: rotate(-6deg); }
  50%      { transform: rotate(7deg); }
`;

const WagGroup = styled.g`
  transform-box: view-box;
  animation: ${wag} 2.4s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const nod = keyframes`
  0%, 60%, 100% { transform: rotate(0deg); }
  75%           { transform: rotate(5deg); }
`;

const Nod = styled.g`
  transform-box: view-box;
  animation: ${nod} 5s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const twinkle = keyframes`
  0%, 100% { scale: 0.6; opacity: 0.6; }
  50%      { scale: 1.1; opacity: 1; }
`;

const Twinkle = styled.path`
  translate: 5px 18px;
  fill: #fff1a0;
  stroke: #d99a2b;
  stroke-width: 0.4;
  transform-box: fill-box;
  transform-origin: center;
  animation: ${twinkle} 1.8s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// ─── Parts ────────────────────────────────────────────────────────────────────

/** A tail, swinging about where it joins on. */
export function Wag({
  origin,
  children,
}: {
  origin: string;
  children: React.ReactNode;
}) {
  return <WagGroup style={{ transformOrigin: origin }}>{children}</WagGroup>;
}

export function Eye({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <Blink>
      <ellipse cx={x} cy={y} fill="#3a2a22" rx={r} ry={r * 1.2} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} fill="#fff" r={r * 0.38} />
    </Blink>
  );
}

export function Blush({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <ellipse cx={x} cy={y} fill="#f07a8a" opacity="0.7" rx={r} ry={r * 0.65} />
  );
}

/** One hen, drawn around the middle of her body. */
function Hen({
  body,
  wing,
  tail,
}: {
  body: string;
  wing: string;
  tail: string;
}) {
  return (
    <>
      <path d="M-5.4 -1 Q-8.6 -3.4 -7.6 -7 Q-4.6 -6.4 -3 -3 Z" fill={tail} />
      <path
        d="M-0.8 4 V6 M1.6 4 V6"
        fill="none"
        stroke="#e08b34"
        strokeWidth="0.8"
      />
      <ellipse cx="0" cy="0.6" fill={body} rx="5.8" ry="4.4" />
      <ellipse cx="-1.2" cy="0.8" fill={wing} rx="3" ry="2.2" />
      <path
        d="M2.2 -6.6 q0.2 -2 1.4 -1 q0.6 -1.8 1.6 -0.2 q1.6 -0.6 1 1.4 Z"
        fill="#d64545"
      />
      <ellipse cx="4.2" cy="-3.6" fill={body} rx="3" ry="3.1" />
      <path d="M6.8 -4 L9.2 -3.2 L6.8 -2.4 Z" fill="#f2a552" />
      <ellipse cx="6.6" cy="-1.4" fill="#d64545" rx="0.7" ry="1" />
      <Eye r={0.62} x={5.2} y={-4.2} />
      <Blush r={0.9} x={3.6} y={-2.4} />
    </>
  );
}

// ─── Animals ──────────────────────────────────────────────────────────────────

const ANIMAL_ART: Record<AnimalId, React.JSX.Element> = {
  hens: (
    <>
      <ellipse cx="15" cy="31" fill="#000" opacity=".16" rx="14" ry="3.08" />
      <rect fill="var(--vale-stall-post)" height="6" width="2.6" x="4" y="25" />
      <rect
        fill="var(--vale-stall-post)"
        height="6"
        width="2.6"
        x="18"
        y="25"
      />
      <rect
        fill="var(--vale-stall-counter)"
        height="20"
        rx="1.4"
        width="20"
        x="2.4"
        y="6"
      />
      <path
        d="M3 12.6 h19 M3 19 h19"
        fill="none"
        opacity=".55"
        stroke="var(--vale-stall-post)"
        strokeWidth="0.7"
      />
      <path d="M-0.6 8.4 L12.4 -4 L25.4 8.4 Z" fill="var(--vale-nessa-roof)" />
      <path
        d="M-0.6 8.4 L12.4 -4 L12.4 8.4 Z"
        fill="var(--vale-nessa-roof-lit)"
      />
      <path
        d="M12.4 2.6 L11 1.2 A0.95 0.95 0 0 1 12.4 0 A0.95 0.95 0 0 1 13.8 1.2 Z"
        fill="#f4a6b4"
      />
      <path
        d="M7.6 25.6 V17.6 Q12.4 11.6 17.2 17.6 V25.6 Z"
        fill="var(--vale-door)"
      />
      <g transform="translate(11.4 22.4) scale(.68)">
        <Hen body="#c98146" tail="#7a4a30" wing="#a9653a" />
      </g>
      <path d="M9 25.6 H16 L18.4 31 H7.4 Z" fill="var(--vale-stall-post)" />
      <path
        d="M9 27.4 h7.4 M8.4 29.4 h9"
        fill="none"
        stroke="var(--vale-stall-counter)"
        strokeWidth="0.7"
      />
      <Peck transform="translate(24.4 25)">
        <Hen body="#fbf3e2" tail="#d9c39c" wing="#e6d6b8" />
      </Peck>
      <ellipse cx="22.4" cy="31.4" fill="#f2c230" rx="0.5" ry="0.4" />
      <ellipse cx="29.4" cy="31.6" fill="#f2c230" rx="0.5" ry="0.4" />
    </>
  ),
  goat: (
    <>
      <ellipse cx="15" cy="30.6" fill="#000" opacity=".16" rx="12" ry="2.64" />
      <path
        d="M8.4 23 V30 M12 24 V30 M18 24 V30 M21.4 23 V30"
        fill="none"
        stroke="#d8ccb6"
        strokeWidth="2.2"
      />
      <path
        d="M8.4 29.8 v.6 M12 29.8 v.6 M18 29.8 v.6 M21.4 29.8 v.6"
        fill="none"
        stroke="#5b4a3c"
        strokeWidth="2.3"
      />
      <Wag origin="6px 16px">
        <path
          d="M6.6 17 Q2.4 14.4 2.8 10.8 Q6.6 11.4 8.8 15 Z"
          fill="#fffaf0"
        />
      </Wag>
      <ellipse cx="14.6" cy="19" fill="#f6efe0" rx="9.4" ry="6.6" />
      <path
        d="M8 15.4 Q12 11.4 17 13.2 Q16.6 18 11.6 18.4 Q8.4 18 8 15.4 Z"
        fill="#b98a5c"
      />
      <path d="M17 18 Q17 9 21 8 L27 10 Q27 17 22 21 Z" fill="#f6efe0" />
      <path
        d="M21 3.4 Q20 -1.6 16.6 -2.4 M25 3.4 Q26 -1.6 29 -2.4"
        fill="none"
        stroke="#a08a68"
        strokeWidth="1.7"
      />
      <path d="M19 5.4 Q14 3.8 12.8 7.4 Q16.4 9.6 19.8 8 Z" fill="#b98a5c" />
      <path d="M27 5.4 Q32 3.8 33 7.4 Q29.6 9.6 26.4 8 Z" fill="#b98a5c" />
      <path
        d="M17.8 6.6 Q18.2 1.4 23 1.4 Q27.8 1.4 28.2 6.6 Q28 13 23 14 Q18 13 17.8 6.6 Z"
        fill="#fffaf0"
      />
      <ellipse cx="23" cy="11" fill="#f7d9cf" rx="3.1" ry="2.4" />
      <path d="M22 10.2 h2 l-1 1 Z" fill="#c97b80" />
      <path
        d="M22 12.2 Q23 13 24 12.2"
        fill="none"
        stroke="#3a2a22"
        strokeWidth="0.5"
      />
      <Eye r={0.95} x={20.6} y={7} />
      <Eye r={0.95} x={25.4} y={7} />
      <Blush r={1} x={19.6} y={9.6} />
      <Blush r={1} x={26.4} y={9.6} />
      <path d="M21.8 13.4 Q23 18.4 24.2 13.4 Z" fill="#e6d6b8" />
      <path
        d="M18.4 16.4 Q21.4 18.6 24.2 15.4"
        fill="none"
        stroke="#d64545"
        strokeWidth="1.3"
      />
      <ellipse cx="21.6" cy="18.6" fill="#f2c230" rx="1.3" ry="1.4" />
      <path
        d="M26.4 12 q2.6 .2 3.4 -1.8"
        fill="none"
        stroke="var(--vale-stem)"
        strokeWidth="0.8"
      />
      <g>
        <ellipse
          cx="30.4"
          cy="8.2"
          fill="#8fa8e8"
          rx="0.8"
          ry="1.4"
          transform="rotate(0 30.4 9.6)"
        />
        <ellipse
          cx="30.4"
          cy="8.2"
          fill="#8fa8e8"
          rx="0.8"
          ry="1.4"
          transform="rotate(72 30.4 9.6)"
        />
        <ellipse
          cx="30.4"
          cy="8.2"
          fill="#8fa8e8"
          rx="0.8"
          ry="1.4"
          transform="rotate(144 30.4 9.6)"
        />
        <ellipse
          cx="30.4"
          cy="8.2"
          fill="#8fa8e8"
          rx="0.8"
          ry="1.4"
          transform="rotate(216 30.4 9.6)"
        />
        <ellipse
          cx="30.4"
          cy="8.2"
          fill="#8fa8e8"
          rx="0.8"
          ry="1.4"
          transform="rotate(288 30.4 9.6)"
        />
        <ellipse cx="30.4" cy="9.6" fill="#f2c230" rx="0.8" ry="0.8" />
      </g>
    </>
  ),
  sheep: (
    <>
      <ellipse cx="16" cy="30.6" fill="#000" opacity=".16" rx="12" ry="2.64" />
      <path
        d="M10 24 V30 M14 25 V30 M19 25 V30 M23 24 V30"
        fill="none"
        stroke="#5a4a4a"
        strokeWidth="2.2"
      />
      <g fill="#e9dfcf">
        <ellipse cx="7" cy="19" fill="#e9dfcf" rx="5" ry="5" />
        <ellipse cx="10" cy="13.4" fill="#e9dfcf" rx="5.2" ry="5.2" />
        <ellipse cx="16" cy="11" fill="#e9dfcf" rx="5.6" ry="5.6" />
        <ellipse cx="22" cy="13" fill="#e9dfcf" rx="5" ry="5" />
        <ellipse cx="25" cy="19" fill="#e9dfcf" rx="5" ry="5" />
        <ellipse cx="21" cy="23.4" fill="#e9dfcf" rx="4.8" ry="4.8" />
        <ellipse cx="14.6" cy="24" fill="#e9dfcf" rx="5" ry="5" />
        <ellipse cx="9.4" cy="23.2" fill="#e9dfcf" rx="4.2" ry="4.2" />
      </g>
      <g fill="#fffaf0">
        <ellipse cx="8.6" cy="17.6" fill="#fffaf0" rx="4.4" ry="4.4" />
        <ellipse cx="12.6" cy="13" fill="#fffaf0" rx="4.6" ry="4.6" />
        <ellipse cx="18.6" cy="12.2" fill="#fffaf0" rx="4.8" ry="4.8" />
        <ellipse cx="23" cy="17" fill="#fffaf0" rx="4.4" ry="4.4" />
        <ellipse cx="16" cy="18.6" fill="#fffaf0" rx="6.6" ry="6.6" />
      </g>
      <Nod style={{ transformOrigin: "16px 20px" }}>
        <path d="M10.6 13 Q5.4 12 5 15.4 Q8.4 17.8 11.4 16 Z" fill="#6b5757" />
        <path
          d="M21.4 13 Q26.6 12 27 15.4 Q23.6 17.8 20.6 16 Z"
          fill="#6b5757"
        />
        <path
          d="M10.4 13.6 Q10.6 9.4 16 9.4 Q21.4 9.4 21.6 13.6 Q21.4 21.8 16 22.2 Q10.6 21.8 10.4 13.6 Z"
          fill="#7a6464"
        />
        <ellipse cx="16" cy="18.6" fill="#947c7a" rx="3.4" ry="2.4" />
        <ellipse cx="12.6" cy="9.6" fill="#fffaf0" rx="2.6" ry="2.6" />
        <ellipse cx="16" cy="8.2" fill="#fffaf0" rx="3" ry="3" />
        <ellipse cx="19.4" cy="9.6" fill="#fffaf0" rx="2.6" ry="2.6" />
        <ellipse cx="13.3" cy="14.4" fill="#fff" rx="1.6" ry="1.8" />
        <ellipse cx="18.7" cy="14.4" fill="#fff" rx="1.6" ry="1.8" />
        <Eye r={1} x={13.5} y={14.6} />
        <Eye r={1} x={18.5} y={14.6} />
        <Blush r={1.1} x={12} y={17.4} />
        <Blush r={1.1} x={20} y={17.4} />
        <path d="M15.1 17.4 h1.8 l-.9 .9 Z" fill="#4a3a3a" />
        <path
          d="M14.8 19.4 Q16 20.4 17.2 19.4"
          fill="none"
          stroke="#4a3a3a"
          strokeWidth="0.6"
        />
      </Nod>
      <path
        d="M11.4 8.2 l-2.6 -2 l.4 3 Z M12 8 l1 -3 l1.4 2.6 Z"
        fill="#d64567"
      />
      <ellipse cx="11.8" cy="8" fill="#f07a9a" rx="0.9" ry="0.9" />
    </>
  ),
};

/** Drawn just left of the animal, on its own tile. */
const READY_ART: Record<AnimalId, React.JSX.Element> = {
  hens: (
    <>
      <ellipse cx="0" cy="29.6" fill="#d9b25a" rx="6" ry="2.6" />
      <ellipse cx="-2" cy="27.4" fill="#fffaf0" rx="2.2" ry="2.8" />
      <ellipse cx="2.2" cy="27.6" fill="#f3d3b3" rx="2.2" ry="2.8" />
      <path
        d="M-5.6 29.6 Q0 32 5.6 29.6"
        fill="none"
        stroke="#a9814f"
        strokeWidth="1.2"
      />
    </>
  ),
  goat: (
    <>
      <path d="M-5 22.4 H4 L3 31 H-4 Z" fill="#a9b7c2" />
      <ellipse
        cx="-0.5"
        cy="22.4"
        fill="#fffaf0"
        rx="4.5"
        ry="1.6"
        stroke="#8596a3"
        strokeWidth="0.7"
      />
      <path
        d="M-5 22 Q-0.5 14.6 4 22"
        fill="none"
        stroke="#8596a3"
        strokeWidth="0.8"
      />
    </>
  ),
  sheep: (
    <>
      <circle cx="-2.4" cy="24.6" fill="#fffaf0" r="3" />
      <circle cx="2" cy="24.4" fill="#e9dfcf" r="3" />
      <path d="M-6 25.6 H5.6 L4 31 H-4.4 Z" fill="#a9814f" />
      <path d="M-5.4 27.8 H5" stroke="#6b5233" strokeWidth="0.8" />
    </>
  ),
};

/**
 * Who lives in the yard. Like the farmer and the cat, they keep one set of
 * colours in both themes: they are what the player is looking for on the grass.
 * The hen house is a building, so it dims at dusk with the others.
 *
 * What an animal has ready stands on the grass beside it, so the map says there
 * is something to collect before the farmer has walked over to ask.
 */
export function AnimalArt({
  animalId,
  ready,
}: {
  animalId: AnimalId;
  ready: boolean;
}) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {ANIMAL_ART[animalId]}
      {ready && (
        <g data-ready={animalId}>
          {READY_ART[animalId]}
          <Twinkle d="M0 -3.4 L0.8 -0.8 L3.4 0 L0.8 0.8 L0 3.4 L-0.8 0.8 L-3.4 0 L-0.8 -0.8 Z" />
        </g>
      )}
    </g>
  );
}
