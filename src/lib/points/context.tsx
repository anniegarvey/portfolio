"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { getTodayDateString } from "@/lib/date";
import { LAST_ACTIVE_DATE_KEY, POINTS_STORAGE_KEY } from "./keys";
import { loadPointsMultiplier, multiplyAward } from "./prestige";
import {
  BIG_WIN_POINTS,
  playBigWinSound,
  playCollectSound,
  playLandSound,
} from "./sounds";

const MAX_PARTICLE_COUNT = 50;
/** How far a spark falls before the first one is swooped up. */
const FALL_MS = 380;
const SWOOP_MS = 640;
/** Downward pull on a falling spark, in px/s². */
const GRAVITY = 900;
/** Launch speed range, in px/s, plus a lift so most rise before falling. */
const LAUNCH_SPEED_MIN = 170;
const LAUNCH_SPEED_SPREAD = 130;
const LAUNCH_LIFT = 200;
/** Extra fall time per spark, so they're swooped up one after another. */
const STAGGER_PER_PARTICLE_MS = 30;
/** Most extra fall time for the last spark of a big reward. */
const MAX_STAGGER_MS = 700;

interface ParticleData {
  id: string;
  originX: number;
  originY: number;
  /** Launch velocity, in px/s. */
  vx: number;
  vy: number;
  /** Ms it falls before being swooped up to the points counter. */
  fallMs: number;
  /** Points this particle carries — increments the counter when it lands */
  amount: number;
  /** Which coin this is, of how many, for the climbing landing note. */
  index: number;
  count: number;
  /** The whole award, so the last coin of a big one can ring a chord. */
  total: number;
}

// ─── Particle ─────────────────────────────────────────────────────────────────

const FALL_FRAMES = 14;
const SWOOP_FRAMES = 18;

type Point = { x: number; y: number };

const place = ({ x, y }: Point, scale: number) =>
  `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;

/** Where a spark is `t` seconds after launch, offset from its origin. */
function fallAt(data: ParticleData, t: number): Point {
  return { x: data.vx * t, y: data.vy * t + (GRAVITY * t * t) / 2 };
}

/**
 * Sparks pop out in every direction and start falling straight away, like a
 * fountain. While falling, each is swooped up in a curve into the counter.
 */
function Particle({
  data,
  onComplete,
}: {
  data: ParticleData;
  onComplete: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const el = ref.current;
    const fallSeconds = data.fallMs / 1000;
    const fallFrames = Array.from({ length: FALL_FRAMES + 1 }, (_, s) => ({
      transform: place(
        fallAt(data, (fallSeconds * s) / FALL_FRAMES),
        s === 0 ? 0 : Math.min(1.1, 0.4 + s / 4),
      ),
    }));
    el?.animate?.(fallFrames, {
      duration: data.fallMs,
      easing: "linear",
      fill: "forwards",
    });

    const swoopTimer = setTimeout(() => {
      // Whichever points display is visible: the header's or the drawer's
      const display = Array.from(
        document.querySelectorAll("[data-points-display]"),
      ).find((d) => d.getBoundingClientRect().width > 0);
      if (!display) return;
      const rect = display.getBoundingClientRect();
      const from = fallAt(data, fallSeconds);
      const to = {
        x: rect.left + rect.width / 2 - data.originX,
        y: rect.top + rect.height / 2 - data.originY,
      };
      // Carry on along its fall a moment, then sweep up to the counter
      const speedY = data.vy + GRAVITY * fallSeconds;
      const via = {
        x: from.x + data.vx * 0.18,
        y: from.y + speedY * 0.18 + 30,
      };
      const swoopFrames = Array.from({ length: SWOOP_FRAMES + 1 }, (_, s) => {
        const t = s / SWOOP_FRAMES;
        const u = 1 - t;
        return {
          transform: place(
            {
              x: u * u * from.x + 2 * u * t * via.x + t * t * to.x,
              y: u * u * from.y + 2 * u * t * via.y + t * t * to.y,
            },
            1.1 - 0.7 * t,
          ),
          opacity: t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1,
        };
      });
      el?.animate?.(swoopFrames, {
        duration: SWOOP_MS,
        easing: "cubic-bezier(0.4, 0, 0.3, 1)",
        fill: "forwards",
      });
    }, data.fallMs);

    const doneTimer = setTimeout(() => {
      onCompleteRef.current(data.id);
    }, data.fallMs + SWOOP_MS);

    return () => {
      clearTimeout(swoopTimer);
      clearTimeout(doneTimer);
    };
  }, [data]);

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: data.originX,
        top: data.originY,
        width: 11,
        height: 11,
        borderRadius: "50%",
        background:
          "radial-gradient(circle at 35% 35%, #ffe066, var(--color-points))",
        boxShadow:
          "0 0 7px 2px color-mix(in oklch, var(--color-points) 55%, transparent)",
        transform: place({ x: 0, y: 0 }, 0),
        pointerEvents: "none",
        zIndex: 9999,
        willChange: "transform, opacity",
      }}
    />
  );
}

// ─── Context ──────────────────────────────────────────────────────────────────

/** The latest award, for the points toast. */
export interface PointsAward {
  /** Counts up with each award, so two equal awards in a row still differ. */
  id: number;
  /** Points earned, after the restart multiplier. */
  amount: number;
  /** What earned them, finishing "for …", such as `for finishing "Walk"`. */
  reason?: string;
  multiplier: number;
}

export interface PointsContextType {
  points: number;
  awardPoints: (amount: number, rect: DOMRect, reason?: string) => void;
  spendPoints: (amount: number) => boolean;
  lastAward: PointsAward | null;
}

const PointsContext = createContext<PointsContextType | undefined>(undefined);

let particleSeq = 0;

export function PointsProvider({ children }: { children: ReactNode }) {
  const [points, setPoints] = useState(0);
  const [particles, setParticles] = useState<ParticleData[]>([]);
  const [mounted, setMounted] = useState(false);
  const [lastAward, setLastAward] = useState<PointsAward | null>(null);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem(POINTS_STORAGE_KEY);
    if (stored) {
      const n = parseInt(stored, 10);
      if (!Number.isNaN(n)) setPoints(n);
    }
  }, []);

  // Kept beside the state so landing a coin can read it outside an updater:
  // dev mode runs updaters twice, which counted every coin twice
  const particlesRef = useRef<ParticleData[]>([]);

  const handleParticleComplete = useCallback((id: string) => {
    const particle = particlesRef.current.find((p) => p.id === id);
    particlesRef.current = particlesRef.current.filter((p) => p.id !== id);
    setParticles(particlesRef.current);
    if (particle && particle.amount > 0) {
      setPoints((pts) => {
        const next = pts + particle.amount;
        localStorage.setItem(POINTS_STORAGE_KEY, String(next));
        return next;
      });
      playLandSound(particle.index, particle.count);
      if (
        particle.index === particle.count - 1 &&
        particle.total >= BIG_WIN_POINTS
      ) {
        playBigWinSound();
      }
    }
  }, []);

  const spendPoints = useCallback(
    (amount: number): boolean => {
      if (points < amount) return false;
      setPoints((pts) => {
        const next = pts - amount;
        localStorage.setItem(POINTS_STORAGE_KEY, String(next));
        return next;
      });
      return true;
    },
    [points],
  );

  // Every award is scaled by the restart multiplier, read fresh each time so
  // a restart in another tab or game counts straight away (ADR 0009).
  const awardPoints = useCallback(
    (baseAmount: number, rect: DOMRect, reason?: string) => {
      if (typeof window === "undefined") return;
      const multiplier = loadPointsMultiplier();
      const amount = multiplyAward(baseAmount, multiplier);
      localStorage.setItem(LAST_ACTIVE_DATE_KEY, getTodayDateString());
      setLastAward((prev) => ({
        id: (prev?.id ?? 0) + 1,
        amount,
        reason,
        multiplier,
      }));
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      // Skip animation for users who prefer reduced motion — just add points
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        setPoints((pts) => {
          const next = pts + amount;
          localStorage.setItem(POINTS_STORAGE_KEY, String(next));
          return next;
        });
        return;
      }

      playCollectSound();

      const particleCount = Math.min(amount, MAX_PARTICLE_COUNT);
      const staggerWindow = Math.min(
        (particleCount - 1) * STAGGER_PER_PARTICLE_MS,
        MAX_STAGGER_MS,
      );

      const newParticles: ParticleData[] = Array.from(
        { length: particleCount },
        (_, i) => {
          const angle =
            (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.8;
          const speed = LAUNCH_SPEED_MIN + Math.random() * LAUNCH_SPEED_SPREAD;
          // Each particle carries 1 point; the last carries any remainder
          const particleAmount =
            i === particleCount - 1 ? amount - (particleCount - 1) : 1;
          const stagger =
            particleCount > 1 ? (i / (particleCount - 1)) * staggerWindow : 0;
          return {
            id: `p-${++particleSeq}`,
            originX: x,
            originY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - LAUNCH_LIFT,
            fallMs: Math.round(FALL_MS + stagger),
            amount: particleAmount,
            index: i,
            count: particleCount,
            total: amount,
          };
        },
      );

      particlesRef.current = [...particlesRef.current, ...newParticles];
      setParticles(particlesRef.current);
    },
    [],
  );

  return (
    <PointsContext.Provider
      value={{ points, awardPoints, spendPoints, lastAward }}
    >
      {children}
      {mounted && particles.length > 0
        ? createPortal(
            particles.map((p) => (
              <Particle
                data={p}
                key={p.id}
                onComplete={handleParticleComplete}
              />
            )),
            document.body,
          )
        : null}
    </PointsContext.Provider>
  );
}

// biome-ignore lint/style/useComponentExportOnlyModules: Standard pattern for Context + Hook
export function usePoints() {
  const ctx = use(PointsContext);
  if (ctx === undefined) {
    throw new Error("usePoints must be used within a PointsProvider");
  }
  return ctx;
}
