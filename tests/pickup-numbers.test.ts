import { describe, it, expect } from 'vitest';
import {
  blockBaseFor, blockRange, STRAGGLER_BASE, MAILED_BASE, BLOCK_SIZE, NEAR_FULL_AT,
  shouldMarkStraggler, withoutPickupDay,
} from '../src/lib/pickup-numbers';

describe('blockBaseFor', () => {
  it('family in a town gets the town base', () => {
    expect(blockBaseFor({ householdType: 'family', straggler: false, cityBlockBase: 1600 })).toBe(1600);
  });
  it('elderly go to the mailed block regardless of town', () => {
    expect(blockBaseFor({ householdType: 'elderly', straggler: false, cityBlockBase: 1500 })).toBe(2500);
  });
  it('disabled go to the mailed block too (owner decision 2026-07-18)', () => {
    expect(blockBaseFor({ householdType: 'disabled', straggler: false, cityBlockBase: 800 })).toBe(2500);
  });
  it('a late elderly application is NOT a straggler — mailed wins', () => {
    expect(blockBaseFor({ householdType: 'elderly', straggler: true, cityBlockBase: 800 })).toBe(2500);
  });
  it('family stragglers go to 2400', () => {
    expect(blockBaseFor({ householdType: 'family', straggler: true, cityBlockBase: 100 })).toBe(2400);
  });
  it('an unseeded city (base 0) yields 0 — callers skip auto-assignment', () => {
    expect(blockBaseFor({ householdType: 'family', straggler: false, cityBlockBase: 0 })).toBe(0);
  });
});

describe('blockRange and constants', () => {
  it('a block runs base..base+99', () => {
    expect(blockRange(1600)).toEqual({ min: 1600, max: 1699 });
  });
  it('constants match the spec', () => {
    expect(STRAGGLER_BASE).toBe(2400);
    expect(MAILED_BASE).toBe(2500);
    expect(BLOCK_SIZE).toBe(100);
    expect(NEAR_FULL_AT).toBe(90);
  });
});

// Sherlyn 2026-12: she gave late families 2400s numbers but never saved the
// separate Straggler box, so the Stragglers view showed 1 of 12. A saved
// 2400s number now marks a family as a straggler for her.
describe('shouldMarkStraggler', () => {
  it('a family given a 2400s number becomes a straggler', () => {
    expect(shouldMarkStraggler({ householdType: 'family', straggler: false, newPu: 2400 })).toBe(true);
    expect(shouldMarkStraggler({ householdType: 'family', straggler: false, newPu: 2499 })).toBe(true);
  });
  it('already a straggler: nothing to do', () => {
    expect(shouldMarkStraggler({ householdType: 'family', straggler: true, newPu: 2405 })).toBe(false);
  });
  it('numbers outside the 2400s never mark', () => {
    expect(shouldMarkStraggler({ householdType: 'family', straggler: false, newPu: 2399 })).toBe(false);
    expect(shouldMarkStraggler({ householdType: 'family', straggler: false, newPu: 2500 })).toBe(false);
    expect(shouldMarkStraggler({ householdType: 'family', straggler: false, newPu: null })).toBe(false);
  });
  it('mailed households are never stragglers', () => {
    expect(shouldMarkStraggler({ householdType: 'elderly', straggler: false, newPu: 2410 })).toBe(false);
    expect(shouldMarkStraggler({ householdType: 'disabled', straggler: false, newPu: 2410 })).toBe(false);
  });
});

describe('withoutPickupDay', () => {
  it('lists only the slips that would print with a blank pickup day', () => {
    const day = { date_text: 'Tue Dec 15th', description: '11 AM' };
    const slips = [
      { app: { id: 1 }, pickup_day: day },
      { app: { id: 2 }, pickup_day: null },
      { app: { id: 3 }, pickup_day: day },
      { app: { id: 4 }, pickup_day: null },
    ];
    expect(withoutPickupDay(slips).map((d) => d.app.id)).toEqual([2, 4]);
  });
});
