import { describe, it, expect } from 'vitest';
import { revenantPlan, revenantDuration, crackJitter, MAX_TOTAL } from './revenant-fx.ts';

describe('revenantPlan', () => {
  it('stays under the time cap at speed 1', () => {
    const p = revenantPlan(false);
    expect(p.total).toBeLessThanOrEqual(MAX_TOTAL);
    expect(p.total).toBe(p.crack + p.open + p.rise + p.pulseUp + p.pulseDown + p.hold);
  });
  it('has dirt and one shake of at most 5 px', () => {
    const p = revenantPlan(false);
    expect(p.dirt).toBeGreaterThan(0);
    expect(p.shake).toBeGreaterThan(0);
    expect(p.shake).toBeLessThanOrEqual(5);
  });
  it('reduced motion: no particles, no shake, same steps', () => {
    const r = revenantPlan(true);
    expect(r.dirt).toBe(0);
    expect(r.shake).toBe(0);
    expect(r.total).toBe(revenantPlan(false).total);
  });
  it('speed divides the duration', () => {
    expect(revenantDuration(2)).toBe(revenantPlan(false).total / 2);
    expect(revenantDuration(0)).toBeGreaterThan(0);
  });
});

describe('crackJitter', () => {
  it('is zero when reduced, at the start and at the end', () => {
    expect(crackJitter(0.3, true)).toBe(0);
    expect(crackJitter(0, false)).toBe(0);
    expect(crackJitter(1, false)).toBe(0);
  });
  it('never moves more than 2 px', () => {
    for (let i = 0; i <= 100; i++) expect(Math.abs(crackJitter(i / 100, false))).toBeLessThanOrEqual(2);
  });
});
