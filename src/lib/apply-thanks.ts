// Where an applicant lands after a real (saved) online application.
//
// Email is optional on both online forms (Family since 2026-12-08,
// Elderly/Disabled since launch). The usual thank-you page promises a
// confirmation email, so someone who left email blank goes to a twin page
// that says we'll reach them by mail or phone instead.
export function thankYouPath(email: string): string {
  return email.trim() === '' ? '/apply/thank-you-no-email' : '/apply/thank-you';
}
