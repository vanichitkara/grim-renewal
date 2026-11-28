import { describe, it, expect } from 'vitest';
import { epitaph, money, yearlySaving, MAX_WORDS } from './epitaph.ts';
import type { RotLevel } from '../animation/rot.ts';

const sub = (over: Record<string, unknown> = {}) => ({
  merchant: 'StreamFlix', chargeCount: 14, billingCycle: 'monthly' as const, monthlyAmount: 15.99, currency: 'USD', ...over,
});
const asm = (level: string, projected12m = 191.88, currency = 'USD') => ({ level: level as 'verified', projected12m, currency });
const words = (s: string) => s.trim().split(/\s+/).length;

describe('epitaph', () => {
  it('every line is at most 9 words, for every level, count, cycle and seed', () => {
    for (const level of [0, 1, 2, 3] as RotLevel[]) {
      for (const chargeCount of [0, 1, 2, 14, 120]) {
        for (const billingCycle of ['monthly', 'annual'] as const) {
          for (let i = 0; i < 40; i++) {
            const e = epitaph(sub({ chargeCount, billingCycle }), asm('verified'), level, `id${i}`);
            expect(words(e.line)).toBeLessThanOrEqual(MAX_WORDS);
            expect(e.line).not.toMatch(/[{}]/);
          }
        }
      }
    }
  });

  it('is deterministic', () => {
    const a = epitaph(sub(), asm('verified'), 2, 'abc');
    expect(epitaph(sub(), asm('verified'), 2, 'abc')).toEqual(a);
  });

  it('the seed changes the line for at least some seeds', () => {
    const lines = new Set(Array.from({ length: 30 }, (_, i) => epitaph(sub(), asm('verified'), 2, `s${i}`).line));
    expect(lines.size).toBeGreaterThan(3);
  });

  it('title names the merchant', () => {
    expect(epitaph(sub(), asm('verified'), 0, 'x').title).toBe('Here lies StreamFlix');
  });

  it('never claims usage', () => {
    for (let i = 0; i < 60; i++) {
      for (const level of [0, 1, 2, 3] as RotLevel[]) {
        expect(epitaph(sub(), asm('verified'), level, `u${i}`).line).not.toMatch(/watch|opened|used|listen|played/i);
      }
    }
  });

  it('count lines need at least 2 charges and use the real count', () => {
    for (let i = 0; i < 60; i++) {
      expect(epitaph(sub({ chargeCount: 1 }), asm('verified'), 2, `c${i}`).line).not.toMatch(/\b1 times/);
    }
    const hit = Array.from({ length: 60 }, (_, i) => epitaph(sub({ chargeCount: 14 }), asm('verified'), 2, `c${i}`).line).find((l) => /\d/.test(l));
    expect(hit).toMatch(/14/);
  });

  it('rot-specific lines only appear at their level', () => {
    for (let i = 0; i < 80; i++) {
      expect(epitaph(sub(), asm('verified'), 0, `r${i}`).line).not.toMatch(/Long dead|Forgotten, yet/);
      expect(epitaph(sub(), asm('verified'), 3, `r${i}`).line).not.toMatch(/Cut down while still fresh/);
    }
  });

  it('saved: verified says Saved, anything else says Will save about', () => {
    expect(epitaph(sub(), asm('verified'), 1, 'a').saved).toBe('Saved $191.88 a year');
    for (const l of ['confirmed', 'likely', 'quiet', 'none']) {
      expect(epitaph(sub(), asm(l), 1, 'a').saved).toBe('Will save about $191.88 a year');
    }
  });

  it('saved falls back to 12 x monthly when there is no projection', () => {
    expect(epitaph(sub({ monthlyAmount: 60 }), asm('confirmed', 0), 1, 'a').saved).toBe('Will save about $720 a year');
  });

  it('uses the assessment currency', () => {
    expect(epitaph(sub(), asm('verified', 100, 'EUR'), 1, 'a').saved).toContain('€100');
  });
});

describe('money', () => {
  it('formats whole and fractional amounts', () => {
    expect(money(720)).toBe('$720');
    expect(money(59.99)).toBe('$59.99');
    expect(money(1234)).toBe('$1,234');
  });
  it('survives bad input and unknown currency', () => {
    expect(money(NaN)).toBe('$0');
    expect(money(-5)).toBe('$0');
    expect(money(5, 'nope')).toContain('5');
  });
});

describe('yearlySaving', () => {
  it('prefers the projection', () => {
    expect(yearlySaving({ monthlyAmount: 10 }, { projected12m: 99 })).toBe(99);
    expect(yearlySaving({ monthlyAmount: 10 }, { projected12m: 0 })).toBe(120);
  });
});
