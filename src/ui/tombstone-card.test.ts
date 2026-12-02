import { describe, it, expect } from 'vitest';
import { buildTombstone, dayText, layoutTombstoneText, stoneInnerWidth, TOMB_PAD_X, TOMB_PAD_TOP, TOMB_PAD_BOTTOM } from './tombstone-card.ts';
import { assessCancellation } from '../savings/assess.ts';
import type { Subscription } from '../types.ts';

const NOW = new Date('2026-11-28T00:00:00Z');
const sub: Subscription = {
  id: 'meal', merchant: 'MealCrate', plan: 'Weekly', monthlyAmount: 59.99, billingCycle: 'monthly', chargeCount: 7,
  totalSpent: 419.93, lastChargeDate: '2026-06-01', renewalDate: null, trialEndDate: null, accountEmail: 'someone@example.com',
  cancelUrl: null, phoneOnly: false, phone: null, memberId: null, forgottenScore: 0.75, state: 'idle', stateChangedAt: '2026-09-01T00:00:00Z',
  chargeDates: ['2026-05-01', '2026-06-01'], currency: 'USD',
};
const a = assessCancellation({ sub, claim: { claimedAt: '2026-10-09' }, now: NOW });

describe('buildTombstone', () => {
  const m = buildTombstone(sub, a, '2026-10-09', NOW);
  it('says only merchant, saving, date and rot word', () => {
    expect(m.title).toBe('Here lies MealCrate');
    expect(m.dateText).toBe('Cancelled 9 Oct 2026');
    expect(m.rot).toBe('Forgotten');
    expect(m.saved).toMatch(/^(Saved|Will save about) \$/);
  });
  it('holds no email address', () => {
    expect(JSON.stringify(m)).not.toMatch(/@|example\.com/);
  });
  it('alt text is the epitaph in words', () => {
    expect(m.alt).toContain(m.title);
    expect(m.alt).toContain(m.line);
    expect(m.alt).toContain(m.saved);
  });
  it('is deterministic and names the file', () => {
    expect(buildTombstone(sub, a, '2026-10-09', NOW)).toEqual(m);
    expect(m.fileName).toBe('tombstone-mealcrate.png');
  });
  it('falls back to today when no date is known', () => {
    expect(buildTombstone(sub, (({ since: _s, ...rest }) => rest)(a), null, NOW).dateText).toBe('Cancelled 28 Nov 2026');
  });
});

describe('dayText', () => {
  it('formats and rejects', () => {
    expect(dayText('2026-10-03T10:00:00Z')).toBe('3 Oct 2026');
    expect(dayText('nope')).toBe('');
    expect(dayText(null)).toBe('');
  });
});

describe('tombstone text layout', () => {
  // A fake canvas: every character is 0.6 x the font size wide, so the test needs no browser.
  const fake = () => {
    const c = { font: '', measureText: (t: string) => ({ width: t.length * 0.6 * Number(/(\d+)px/.exec(c.font)?.[1] ?? 10) }) as TextMetrics };
    return c;
  };
  const stone = { tx0: 38, tx1: 112, top: 6, archR: 37, cx: 75, bottomRow: 72 };

  for (const merchant of ['MealCrate', 'StreamFlix Premium', 'The Extremely Long Monthly Meal Kit Subscription Company']) {
    it(`keeps every line inside the stone with padding (${merchant})`, () => {
      const m = buildTombstone({ ...sub, merchant }, a, '2026-10-09', NOW);
      const ctx = fake();
      const lines = layoutTombstoneText(ctx, m, 'sans-serif', stone);
      expect(lines.length).toBeGreaterThanOrEqual(4);
      for (const l of lines) {
        ctx.font = l.font;
        expect(ctx.measureText(l.text).width, l.text).toBeLessThanOrEqual(l.maxW);
        expect(l.maxW).toBeLessThanOrEqual(stoneInnerWidth(stone, l.y - l.size, l.y) + 0.001);
        expect(l.y - l.size).toBeGreaterThanOrEqual((stone.top + 11) * 4 + TOMB_PAD_TOP - 1);
        expect(l.y).toBeLessThanOrEqual(stone.bottomRow * 4 - TOMB_PAD_BOTTOM);
      }
    });
  }

  it('the inner width leaves the side padding and narrows in the arch', () => {
    const body = stoneInnerWidth(stone, 200, 220);
    expect(body).toBe((stone.tx1 - stone.tx0) * 4 - 2 * TOMB_PAD_X);
    expect(stoneInnerWidth(stone, 60, 70)).toBeLessThan(body);
  });
});
