import { describe, it, expect } from 'vitest';
import { buildTombstone, dayText } from './tombstone-card.ts';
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
