import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { thankYouPath } from '../src/lib/apply-thanks';

// Owner decision 2026-12-08: email is optional on BOTH online forms. An
// applicant who leaves it blank must not be told "a confirmation email is on
// its way" — they land on a page that says we'll reach them by mail or phone.
describe('thankYouPath', () => {
  it('sends applicants who gave an email to the usual thank-you page', () => {
    expect(thankYouPath('sue@example.com')).toBe('/apply/thank-you');
  });

  it('sends applicants with no email to the mail-or-phone page', () => {
    expect(thankYouPath('')).toBe('/apply/thank-you-no-email');
    expect(thankYouPath('   ')).toBe('/apply/thank-you-no-email');
  });
});

describe('both online forms use it', () => {
  for (const form of ['family', 'elderly']) {
    const src = readFileSync(`src/pages/apply/${form}.astro`, 'utf8');

    it(`${form}: redirects a real submission via thankYouPath`, () => {
      expect(src).toContain('Astro.redirect(thankYouPath(result.clean.email), 303)');
    });

    it(`${form}: only sends the confirmation email when one was given`, () => {
      // The guard must sit directly around the sendEmail call.
      expect(src).toMatch(/if \(result\.clean\.email !== ''\) \{\s*await sendEmail\(/);
    });

    it(`${form}: labels the email box optional and says no email is OK`, () => {
      expect(src).toMatch(/Email address <span class="font-normal">\(optional\)<\/span>/);
      expect(src).toContain("No email? That's OK");
      expect(src).toContain('id="email-hint"');
    });
  }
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
