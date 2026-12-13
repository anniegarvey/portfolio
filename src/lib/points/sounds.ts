import { getAudioContext } from "@/lib/sound";

export function playCollectSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Quick ascending arpeggio — coin pickup feel
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
  for (let i = 0; i < notes.length; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.value = notes[i];
    osc.type = "sine";

    const t = ctx.currentTime + i * 0.06;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.start(t);
    osc.stop(t + 0.18);
  }
}

/** From this many points, the last coin's landing rings a chord. */
export const BIG_WIN_POINTS = 10;

// Two octaves of C major pentatonic, from C5: the ladder landing coins climb
const LADDER = [
  523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760,
  2093, 2349.32, 2637.02, 3135.96, 3520,
];

function pluck(ctx: AudioContext, frequency: number, at: number, peak: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = "triangle";
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.22);
  osc.start(at);
  osc.stop(at + 0.27);
}

/** The ladder note for coin `index` of `count`, spread over the whole ladder. */
export function ladderStep(index: number, count: number): number {
  if (count <= LADDER.length) return Math.min(index, LADDER.length - 1);
  return Math.round((index * (LADDER.length - 1)) / (count - 1));
}

/**
 * A coin landing in the points counter: each one plucks the next note up,
 * so a big reward audibly climbs. Softer when there are many, so a big
 * reward isn't louder, just longer.
 */
export function playLandSound(index = 0, count = 1): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const peak = 0.055 * Math.min(1, (8 / count) ** 0.35);
  pluck(ctx, LADDER[ladderStep(index, count)], ctx.currentTime, peak);
}

/** A bright chord once the last coin of a big reward lands. */
export function playBigWinSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const t = ctx.currentTime + 0.05;
  [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = frequency;
    osc.type = "triangle";
    const at = t + i * 0.03;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.045, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.9);
    osc.start(at);
    osc.stop(at + 0.95);
  });
}
