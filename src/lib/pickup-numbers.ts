// Which pickup-number block an application belongs to. Sherlyn's system
// (see docs/superpowers/specs/2026-07-18-town-blocks-design.md): each town
// owns a 100-number block (cities.block_base, first applicant = the base
// itself); stragglers get the 2400s; elderly and disabled households are
// mailed gift cards — they never go through packing — and get the 2500s.
// The 2600 "Kids without toys" block is deliberately NOT modeled: the
// operator types those few numbers by hand.

export const STRAGGLER_BASE = 2400;
export const MAILED_BASE = 2500; // elderly + disabled: mailed, never packed
export const BLOCK_SIZE = 100;
export const NEAR_FULL_AT = 90; // warn when a town has used this many numbers

export function blockBaseFor(app: {
  householdType: 'family' | 'elderly' | 'disabled';
  straggler: boolean;
  cityBlockBase: number;
}): number {
  // Mailed households outrank straggler status: stragglers are a packing
  // concept, and mailed households never go through packing.
  if (app.householdType === 'elderly' || app.householdType === 'disabled') return MAILED_BASE;
  if (app.straggler) return STRAGGLER_BASE;
  return app.cityBlockBase;
}

export function blockRange(base: number): { min: number; max: number } {
  return { min: base, max: base + BLOCK_SIZE - 1 };
}

// Sherlyn 2026-12: she treats a 2400s number AS the straggler decision — she
// typed 2400s numbers on 11 late families but never saved the separate
// Straggler box, so the Stragglers view (straggler = 1) showed just one.
// Saving a 2400s number on a family now ticks the box for her. It never
// UN-ticks (moving a number out of the 2400s leaves the box alone — still
// her call), and mailed households are never stragglers (see blockBaseFor).
export function shouldMarkStraggler(app: {
  householdType: 'family' | 'elderly' | 'disabled';
  straggler: boolean;
  newPu: number | null;
}): boolean {
  if (app.householdType !== 'family' || app.straggler || app.newPu == null) return false;
  const { min, max } = blockRange(STRAGGLER_BASE);
  return app.newPu >= min && app.newPu <= max;
}

// Slips whose pickup day resolves to nothing print a blank "Pick up: ____"
// line — families then don't know when to come (Sherlyn 2026-12). The print
// pages list these above the stack so a dateless slip never goes out unnoticed.
export function withoutPickupDay<T extends { pickup_day: unknown }>(slips: T[]): T[] {
  return slips.filter((d) => d.pickup_day == null);
}
