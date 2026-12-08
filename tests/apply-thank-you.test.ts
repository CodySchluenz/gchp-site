import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { thankYouPath } from '../src/lib/apply-thanks';

// Email is optional on the Elderly/Disabled form. The usual thank-you page
// promises "a confirmation email is on its way", so an elderly applicant who
// left email blank lands on a twin page that promises mail or phone instead.
// (The Family form requires email — Sherlyn's call, 2026-12-08 — so it always
// uses the usual page.)
describe('thankYouPath', () => {
  it('sends applicants who gave an email to the usual thank-you page', () => {
    expect(thankYouPath('sue@example.com')).toBe('/apply/thank-you');
  });

  it('sends applicants with no email to the mail-or-phone page', () => {
    expect(thankYouPath('')).toBe('/apply/thank-you-no-email');
    expect(thankYouPath('   ')).toBe('/apply/thank-you-no-email');
  });
});

describe('which form uses which page', () => {
  it('the Elderly/Disabled form picks the page from the email it saved', () => {
    const src = readFileSync('src/pages/apply/elderly.astro', 'utf8');
    expect(src).toContain('Astro.redirect(thankYouPath(result.clean.email), 303)');
  });

  it('the Family form (email required) keeps the usual page', () => {
    const src = readFileSync('src/pages/apply/family.astro', 'utf8');
    expect(src).not.toContain('thank-you-no-email');
    expect(src).not.toContain('thankYouPath');
  });
});

describe('the no-email thank-you page', () => {
  const page = readFileSync('src/pages/apply/thank-you-no-email.astro', 'utf8');

  it('is not indexed and passes its own description', () => {
    expect(page).toContain('noindex');
    expect(page).toMatch(/<Site[^>]+description=/);
  });

  it('confirms receipt and says we will reach them by mail or phone', () => {
    expect(page).toContain('We received your application. Thank you!');
    expect(page).toContain('by mail or by phone');
    expect(page).toContain('608-723-2136 ext 1194');
  });

  it('never promises an email', () => {
    expect(page).not.toContain('confirmation email');
    expect(page).not.toContain('on its way');
    expect(page).not.toContain('Not spam');
  });
});
