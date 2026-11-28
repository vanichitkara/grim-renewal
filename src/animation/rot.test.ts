import { describe, it, expect } from 'vitest';
import { rotLevel, rotLabel, mixHex, ROT_THRESHOLDS, ROT_LABELS } from './rot.ts';

const NOW = Date.parse('2026-11-28T00:00:00Z');
const ago = (months: number) => new Date(NOW - months * 30.44 * 86_400_000).toISOString();
// 3 months ago: no tie-break fires.
const lvl = (score: number | undefined, last = ago(3)) =>
  rotLevel({ forgottenScore: score as number, lastChargeDate: last }, NOW);

describe('rotLevel', () => {
  it('maps score edges to levels', () => {
    expect(lvl(0)).toBe(0);
    expect(lvl(ROT_THRESHOLDS[0] - 0.06)).toBe(0);
    expect(lvl(ROT_THRESHOLDS[0])).toBe(1);
    expect(lvl(ROT_THRESHOLDS[1] - 0.06)).toBe(1);
    expect(lvl(ROT_THRESHOLDS[1])).toBe(2);
    expect(lvl(ROT_THRESHOLDS[2] - 0.06)).toBe(2);
    expect(lvl(ROT_THRESHOLDS[2])).toBe(3);
    expect(lvl(1)).toBe(3);
  });
  it('clamps scores outside 0..1', () => {
    expect(lvl(-2)).toBe(0);
    expect(lvl(7)).toBe(3);
  });
  it('a missing or bad score is level 0', () => {
    expect(lvl(undefined)).toBe(0);
    expect(lvl(NaN)).toBe(0);
    expect(lvl(undefined, ago(24))).toBe(0);
  });
  it('months break ties only near a threshold', () => {
    expect(lvl(0.57, ago(8))).toBe(2);   // just below 0.6, old: up
    expect(lvl(0.57, ago(3))).toBe(1);
    expect(lvl(0.5, ago(24))).toBe(1);   // far from threshold: no change
    expect(lvl(0.62, ago(0.2))).toBe(1); // just above 0.6, fresh charge: down
    expect(lvl(0.62, ago(3))).toBe(2);
    expect(lvl(0.99, ago(24))).toBe(3);  // never above 3
    expect(lvl(0.02, ago(0.1))).toBe(0); // never below 0
  });
  it('a bad date does not move the level', () => {
    expect(lvl(0.57, 'nope')).toBe(1);
  });
});

describe('labels and mix', () => {
  it('has a word per level', () => {
    expect(ROT_LABELS).toEqual(['Fresh', 'Fading', 'Forgotten', 'Long dead']);
    expect(rotLabel(2)).toBe('Forgotten');
    expect(rotLabel(9)).toBe('Long dead');
  });
  it('mixes hex colours', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#8fc25a', '#8fc25a', 0.3)).toBe('#8fc25a');
  });
});
