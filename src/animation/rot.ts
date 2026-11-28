/**
 * Rot meter: how forgotten a subscription is, as a level 0..3.
 * Pure (no DOM). zombie.ts and door.ts draw the level; hallway.ts puts its word in the aria text.
 */

import type { Subscription } from '../types.ts';

export type RotLevel = 0 | 1 | 2 | 3;

/** forgottenScore at or above this value reaches level 1, 2, 3. */
export const ROT_THRESHOLDS = [0.35, 0.6, 0.85] as const;

/** Scores this close to a threshold are settled by months since the last charge. */
export const ROT_TIE_BAND = 0.05;
/** In the band below a threshold, this many months or more bumps the level up. */
export const ROT_TIE_UP_MONTHS = 6;
/** In the band above a threshold, fewer months than this drops the level down. */
export const ROT_TIE_DOWN_MONTHS = 1;

export const ROT_LABELS: readonly string[] = ['Fresh', 'Fading', 'Forgotten', 'Long dead'];

const MONTH_MS = 30.44 * 86_400_000;

/** Whole months between an ISO date and `now`. NaN when the date is missing or bad. */
export function monthsSince(iso: string | null | undefined, now: number = Date.now()): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? Math.max(0, (now - t) / MONTH_MS) : NaN;
}

export function rotLevel(
  sub: Pick<Subscription, 'forgottenScore' | 'lastChargeDate'>,
  now: number = Date.now(),
): RotLevel {
  const s = sub.forgottenScore;
  if (typeof s !== 'number' || !Number.isFinite(s)) return 0;
  const score = Math.min(1, Math.max(0, s));
  let level = ROT_THRESHOLDS.filter((t) => score >= t).length;
  const months = monthsSince(sub.lastChargeDate, now);
  if (Number.isFinite(months)) {
    const next = ROT_THRESHOLDS[level];
    const here = level > 0 ? ROT_THRESHOLDS[level - 1] : undefined;
    if (next !== undefined && score >= next - ROT_TIE_BAND && months >= ROT_TIE_UP_MONTHS) level += 1;
    else if (here !== undefined && score < here + ROT_TIE_BAND && months < ROT_TIE_DOWN_MONTHS) level -= 1;
  }
  return level as RotLevel;
}

export const rotLabel = (level: number): string => ROT_LABELS[Math.min(3, Math.max(0, Math.round(level)))]!;

/** Mix two #rrggbb colours; returns a #rrggbb string (palette colours in, derived shade out). */
export function mixHex(a: string, b: string, t: number): string {
  const n = (c: string) => parseInt(c.slice(1), 16);
  const ch = (v: number, s: number) => (v >> s) & 255;
  const out = [16, 8, 0].map((s) => Math.round(ch(n(a), s) + (ch(n(b), s) - ch(n(a), s)) * t));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}
