import { describe, it, expect } from 'vitest';
import { kitTabs } from '../ui/cancel-kit.ts';
import { disputeLetter } from './drafts.ts';

describe('kitTabs', () => {
  it('opens on dispute when asked, even if the status word is not Came back', () => {
    const k = kitTabs(['online', 'email', 'phone'], 'Waiting to verify', 'online', 'dispute');
    expect(k.tabs).toEqual(['online', 'email', 'phone', 'dispute']);
    expect(k.first).toBe('dispute');
  });
  it('keeps the usual first tab and no dispute tab by default', () => {
    const k = kitTabs(['phone', 'email', 'online'], 'Found', 'phone');
    expect(k.tabs).not.toContain('dispute');
    expect(k.first).toBe('phone');
  });
  it('Came back adds the tab but does not change the first tab', () => {
    const k = kitTabs(['email'], 'Came back', 'email');
    expect(k.tabs).toEqual(['email', 'dispute']);
    expect(k.first).toBe('email');
  });
});

describe('dispute letter dates', () => {
  it('fills the cancel date and the new charge date and amount', () => {
    const t = disputeLetter({ merchant: 'MealCrate', cancelledOn: '2026-11-20', newChargeDate: '2026-11-28', amountText: '$59.99' });
    expect(t).toContain('$59.99');
    expect(t).toContain('on 2026-11-28');
    expect(t).toContain('on 2026-11-20');
  });
  it('never invents a date', () => {
    const t = disputeLetter({ merchant: 'MealCrate', cancelledOn: null, newChargeDate: null, amountText: '$59.99' });
    expect(t).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});
