/**
 * Epitaph for a cancelled subscription. Pure (no DOM), deterministic: same input, same words.
 * Every line is true to what the app knows: charge count, billing cycle, how forgotten
 * (the rot label) and the savings numbers. It never claims usage ("watched", "opened"),
 * because receipts do not show usage.
 */
import type { Subscription } from '../types.ts';
import type { Assessment } from '../savings/assess.ts';
import { rotLabel, type RotLevel } from '../animation/rot.ts';

export interface Epitaph {
  title: string;
  line: string;
  saved: string;
}

/** Longest line, in words. */
export const MAX_WORDS = 9;

interface Facts { n: number; cycle: string; label: string }

/** A template. `{n}` is the charge count, `{cycle}` monthly/yearly, `{label}` the rot label. */
interface Line { t: string; needsCount?: boolean; levels?: readonly RotLevel[] }

const LINES: readonly Line[] = [
  { t: 'Charged {n} times. Missed by no one.', needsCount: true, levels: [2, 3] },
  { t: 'Billed {n} times. Buried in one.', needsCount: true },
  { t: 'It billed {cycle}. Now it rests.' },
  { t: 'Billed {cycle}. Buried for good.' },
  { t: 'Rot level: {label}. Rest in peace.' },
  { t: 'Forgotten, yet charged {n} times.', needsCount: true, levels: [2, 3] },
  { t: 'Long dead. Still billing. Not anymore.', levels: [3] },
  { t: 'Gone, but not forgotten. Well, forgotten.', levels: [1, 2, 3] },
  { t: 'Fading away, then cut down.', levels: [1] },
  { t: 'Cut down while still fresh.', levels: [0] },
  { t: 'Taken by one tap. It had it coming.' },
  { t: 'Paid {n} times. Paid no more.', needsCount: true },
];

/** FNV-1a: small, stable across runs and platforms. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** "$720" or "$59.99". Falls back to the plain code when the currency is unknown. */
export function money(amount: number, currency: string = 'USD'): string {
  const a = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const digits = Math.abs(a - Math.round(a)) < 0.005 ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(a);
  } catch {
    return `${a.toFixed(digits)} ${currency}`;
  }
}

/** The yearly saving: the assessment's own 12-month projection, else 12 x the monthly price. */
export function yearlySaving(sub: Pick<Subscription, 'monthlyAmount'>, a: Pick<Assessment, 'projected12m'>): number {
  return a.projected12m > 0 ? a.projected12m : Math.round(sub.monthlyAmount * 12 * 100) / 100;
}

export function epitaph(
  sub: Pick<Subscription, 'merchant' | 'chargeCount' | 'billingCycle' | 'monthlyAmount' | 'currency'>,
  assessment: Pick<Assessment, 'level' | 'projected12m' | 'currency'>,
  level: RotLevel,
  seed: string,
): Epitaph {
  const n = Number.isFinite(sub.chargeCount) ? Math.floor(sub.chargeCount) : 0;
  const facts: Facts = { n, cycle: sub.billingCycle === 'annual' ? 'yearly' : 'monthly', label: rotLabel(level) };
  const pool = LINES.filter((l) => (!l.needsCount || n >= 2) && (!l.levels || l.levels.includes(level)));
  const pick = pool[hash(seed) % pool.length]!;
  const line = pick.t.replace('{n}', String(facts.n)).replace('{cycle}', facts.cycle).replace('{label}', facts.label);

  const currency = assessment.currency || sub.currency || 'USD';
  const amount = money(yearlySaving(sub, assessment), currency);
  const saved = assessment.level === 'verified' ? `Saved ${amount} a year` : `Will save about ${amount} a year`;
  return { title: `Here lies ${sub.merchant}`, line, saved };
}

/** Every template, for tests and the spec. */
export const EPITAPH_LINES: readonly string[] = LINES.map((l) => l.t);
