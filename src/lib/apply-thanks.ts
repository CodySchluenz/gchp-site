// Where an Elderly/Disabled applicant lands after a real (saved) application.
//
// Email is optional on that form. The usual thank-you page promises a
// confirmation email, so someone who left email blank goes to a twin page
// that says we'll reach them by mail or phone instead. The Family form
// requires email (Sherlyn's call, 2026-12-08), so it always uses the usual page.
export function thankYouPath(email: string): string {
  return email.trim() === '' ? '/apply/thank-you-no-email' : '/apply/thank-you';
}
