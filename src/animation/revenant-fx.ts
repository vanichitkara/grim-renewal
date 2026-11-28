/**
 * Revenant burst: pure timing and particle counts. No canvas, no DOM.
 * hallway.ts plays the steps; this says how long each lasts and what is allowed.
 * All durations are ms at speed 1. The caller divides by tune.speed (tween helpers already do).
 */

export interface RevenantPlan {
  /** Tombstone cracks (jitter), then sinks. */
  crack: number;
  /** Door swings open. */
  open: number;
  /** Zombie bursts up. */
  rise: number;
  /** Grow pulse up, then back. */
  pulseUp: number;
  pulseDown: number;
  /** Bubble stays this long before the Fight back button takes over. */
  hold: number;
  /** Sum of all steps. Never above MAX_TOTAL. */
  total: number;
  /** Dirt particles to spawn. 0 with reduced motion. */
  dirt: number;
  /** Camera shake in px (one hit). 0 with reduced motion. Never above 5. */
  shake: number;
}

/** The whole burst must stay under this (ms at speed 1). */
export const MAX_TOTAL = 2500;
export const DIRT = 22;
export const SHAKE = 5;

export function revenantPlan(reduced: boolean): RevenantPlan {
  const p = { crack: 420, open: 380, rise: 520, pulseUp: 200, pulseDown: 260, hold: 700 };
  const total = p.crack + p.open + p.rise + p.pulseUp + p.pulseDown + p.hold;
  return { ...p, total, dirt: reduced ? 0 : DIRT, shake: reduced ? 0 : SHAKE };
}

/** Wall-clock length of the burst at a given speed multiplier (tune.speed, paceMul). */
export function revenantDuration(speed: number): number {
  return revenantPlan(false).total / Math.max(0.1, speed);
}

/** Tombstone crack jitter: x offset in px at progress 0..1. Fades to 0 so the stone ends where it began. */
export function crackJitter(progress: number, reduced: boolean): number {
  if (reduced) return 0;
  const p = Math.min(1, Math.max(0, progress));
  return Math.round(Math.sin(p * 40) * 2 * (1 - p));
}
