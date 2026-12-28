import { keyframes, styled } from "next-yak";
import { Blush, Eye, Wag } from "./AnimalArt";
import { ChimneySmoke } from "./ChimneySmoke";

/**
 * Everything that lives on the water: Isla's houseboat, the old jetty and the
 * otter. All of it sits in the river tile beside the bank and reaches out of it
 * a little, so it looks moored rather than stamped on.
 */

const bobbing = keyframes`
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(1.4px); }
`;

const Float = styled.g`
  animation: ${bobbing} 4.6s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/** Only lit at dusk, like the cottage windows. */
const LampGlow = styled.circle`
  fill: light-dark(transparent, rgb(255 210 110 / 0.35));
`;

/** Red-roofed and blue-hulled, with a lamp that never quite goes out. */
export function BoatArt() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Float>
        <ellipse
          cx="16"
          cy="29.6"
          fill="var(--vale-water-glint)"
          opacity=".7"
          rx="17"
          ry="3"
        />
        <path
          d="M-1.4 18 H33.4 Q32.6 29.4 26 30 H6 Q-0.6 29.4 -1.4 18 Z"
          fill="var(--vale-wren-roof)"
        />
        <path d="M-1.4 18 H33.4 L33 21 H-1 Z" fill="#e2b94e" />
        <path
          d="M2 25 H30"
          fill="none"
          stroke="var(--vale-wren-roof-lit)"
          strokeWidth="1"
        />
        <rect
          fill="var(--vale-wren-wall)"
          height="14.6"
          rx="1.4"
          width="22"
          x="4"
          y="3.6"
        />
        <path
          d="M1.6 5 Q2 -0.8 7 -1 H23 Q28 -0.8 28.4 5 Z"
          fill="var(--vale-nessa-roof)"
        />
        <path
          d="M1.6 5 Q2 -0.8 7 -1 H15 V5 Z"
          fill="var(--vale-nessa-roof-lit)"
        />
        <rect
          fill="var(--vale-chimney)"
          height="6.6"
          rx=".8"
          width="3.2"
          x="21"
          y="-6.6"
        />
        <rect
          fill="var(--vale-chimney)"
          height="1.6"
          rx=".8"
          width="4.4"
          x="20.4"
          y="-7.4"
        />
        <ChimneySmoke x={22.6} y={-8} />
        <ellipse
          cx="9.4"
          cy="10"
          fill="var(--vale-stall-post)"
          rx="3.6"
          ry="3.6"
        />
        <ellipse cx="9.4" cy="10" fill="var(--vale-window)" rx="2.7" ry="2.7" />
        <path
          d="M9.4 7.3 v5.4 M6.7 10 h5.4"
          fill="none"
          stroke="var(--vale-stall-post)"
          strokeWidth="0.6"
        />
        <rect
          fill="var(--vale-door)"
          height="11.2"
          rx="1"
          width="6.2"
          x="16.6"
          y="7"
        />
        <ellipse cx="21.4" cy="13" fill="#e5c165" rx="0.6" ry="0.6" />
        <path
          d="M19.7 11 l-1.2 -1.2 a.8 .8 0 0 1 1.2 -1 a.8 .8 0 0 1 1.2 1 Z"
          fill="#f4a6b4"
        />
        <ellipse cx="5.8" cy="16.4" fill="#f07a9a" rx="1.2" ry="1.2" />
        <ellipse cx="8" cy="16.4" fill="#f6cf4a" rx="1.2" ry="1.2" />
        <ellipse cx="10.2" cy="16.4" fill="#c9a0e0" rx="1.2" ry="1.2" />
        <ellipse cx="12.4" cy="16.4" fill="#f07a9a" rx="1.2" ry="1.2" />
        <rect
          fill="var(--vale-stall-post)"
          height="2"
          rx=".6"
          width="9"
          x="4.6"
          y="16.8"
        />
        <path
          d="M29.6 18 V7.4 q0 -1.8 -1.8 -1.8"
          fill="none"
          stroke="var(--vale-stall-post)"
          strokeWidth="1"
        />
        <LampGlow cx="27.6" cy="8.6" r="4.6" />
        <ellipse cx="27.6" cy="8.6" fill="#ffd97a" rx="1.5" ry="1.9" />
      </Float>
    </g>
  );
}

/** Mended planks, a basket of lilies, and a lamp for Isla to steer by. */
export function JettyArt() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M4 20 V31 M15 21 V32 M26 20 V31"
        fill="none"
        stroke="var(--vale-bark)"
        strokeWidth="2.6"
      />
      <path d="M-1 15 H34 V22.4 H-1 Z" fill="var(--vale-stall-counter)" />
      <path
        d="M5 15.4 v6.6 M11 15.4 v6.6 M17 15.4 v6.6 M23 15.4 v6.6 M29 15.4 v6.6"
        fill="none"
        stroke="var(--vale-stall-post)"
        strokeWidth="0.8"
      />
      <rect
        fill="var(--vale-stall-post)"
        height="2"
        width="35"
        x="-1"
        y="21.4"
      />
      <path
        d="M4 15 V6 M26 15 V4"
        fill="none"
        stroke="var(--vale-bark)"
        strokeWidth="2.4"
      />
      <path
        d="M26 6 q4 -.4 4 3"
        fill="none"
        stroke="var(--vale-bark)"
        strokeWidth="1"
      />
      <LampGlow cx="30" cy="11" r="5" />
      <ellipse cx="30" cy="11" fill="#ffd97a" rx="1.7" ry="2.1" />
      <path d="M8.4 9.4 h9 l-1 5.8 h-7 Z" fill="#c9a063" />
      <path
        d="M8.8 11.4 h8.2 M9.2 13.2 h7.4"
        fill="none"
        stroke="#a9804a"
        strokeWidth="0.6"
      />
      <path
        d="M9 9.6 Q13 3.6 17 9.6"
        fill="none"
        stroke="#a9804a"
        strokeWidth="0.9"
      />
      <ellipse cx="11" cy="9" fill="#f3a6cf" rx="1.6" ry="1.6" />
      <ellipse cx="14.4" cy="9" fill="#fffaf0" rx="1.4" ry="1.4" />
      <ellipse cx="6" cy="28.6" fill="var(--vale-leaf)" rx="4.6" ry="1.8" />
      <g>
        <path
          d="M6 28 Q2.4 26.6 2.6 24 Q5 24.6 6 28 Z M6 28 Q9.6 26.6 9.4 24 Q7 24.6 6 28 Z"
          fill="#f3a6cf"
        />
        <path d="M6 28 Q4 24.4 6 22.4 Q8 24.4 6 28 Z" fill="#ffe3f1" />
      </g>
      <ellipse cx="21" cy="29.6" fill="var(--vale-leaf)" rx="3.6" ry="1.4" />
    </g>
  );
}

/** On its back, holding the good stone. */
export function OtterArt() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Float>
        <ellipse
          cx="16"
          cy="26"
          fill="var(--vale-water-glint)"
          opacity=".75"
          rx="14"
          ry="4"
        />
        <Wag origin="26px 24px">
          <path d="M24 21 Q31 19 33 23.6 Q29 26.6 24 25.6 Z" fill="#7a5640" />
        </Wag>
        <ellipse cx="18.6" cy="22" fill="#8f674d" rx="9.6" ry="4.8" />
        <ellipse cx="19" cy="20.8" fill="#cfa88a" rx="7.2" ry="3.2" />
        <ellipse
          cx="26.6"
          cy="19.4"
          fill="#7a5640"
          rx="1.8"
          ry="2.2"
          transform="rotate(24 26.6 19.4)"
        />
        <ellipse cx="24" cy="18.4" fill="#7a5640" rx="1.7" ry="2.1" />
        <ellipse cx="5.4" cy="11.4" fill="#7a5640" rx="2" ry="2" />
        <ellipse cx="14.6" cy="11.4" fill="#7a5640" rx="2" ry="2" />
        <ellipse cx="10" cy="16" fill="#8f674d" rx="7" ry="6.6" />
        <ellipse cx="10" cy="18.6" fill="#e6cdb4" rx="4.6" ry="3.4" />
        <Eye r={1.05} x={7.4} y={15.2} />
        <Eye r={1.05} x={12.6} y={15.2} />
        <ellipse cx="10" cy="17" fill="#3a2a22" rx="1.4" ry="1" />
        <path
          d="M8.6 19 Q9.4 20 10 19 Q10.6 20 11.4 19"
          fill="none"
          stroke="#3a2a22"
          strokeWidth="0.6"
        />
        <path
          d="M5.6 18 l-3 -.4 M5.8 19.2 l-2.8 .8 M14.4 18 l3 -.4"
          fill="none"
          stroke="#f7f0e2"
          strokeWidth="0.45"
        />
        <Blush r={1} x={5.6} y={17} />
        <Blush r={1} x={14.4} y={17} />
        <ellipse cx="17.6" cy="18.6" fill="#c2beb5" rx="2.6" ry="2.2" />
        <ellipse cx="17" cy="18" fill="#e2dfd8" rx="1" ry="0.7" />
        <ellipse cx="15.8" cy="20" fill="#7a5640" rx="1.6" ry="1.2" />
        <ellipse cx="19.8" cy="19.8" fill="#7a5640" rx="1.6" ry="1.2" />
        <path
          d="M4 27.4 q5 2.4 11 1.4 M19 29 q5 0 9 -1.6"
          fill="none"
          stroke="var(--vale-water)"
          strokeWidth="1"
        />
      </Float>
    </g>
  );
}
