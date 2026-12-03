import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getTestDb } from './helpers/d1';
import {
  insertApplication, assignPuNumber, setPuNumber, softDeleteApplication,
  nextFreeInBlock, puHolder, giveNextStragglerNumber, type NewApplication,
} from '../src/lib/db';

// Sherlyn 2026-12-03: she typed 2411 for a late family, 2411 was already
// taken, and the old message named the other record's id (#1804), which she
// read as a pickup number. These cover the helpers behind the clearer message
// and the one-press "Give the next straggler number" button.
const app: NewApplication = {
  firstName: 'Late', lastName: 'Family', address: '1', cityId: 13, phone: '6', email: 'a@b.co',
  diabetic: false, permanentlyDisabled: false, shareWithSponsor: false, fullTimeResidenceConfirmed: true,
  yearsReceivedHelp: 0, adoptedLastYear: false, bedChoice: 'none', bedSize: null, noEmploymentConfirmed: true,
  employers: [],
  benefits: { foodShareAmount: null, socialSecurityAmount: null, socialSecurityFor: '', ssiAmount: null, ssiFor: '', childSupportAmount: null, childSupportFor: '', unemploymentWeeklyAmount: null, unemploymentFor: '', otherIncomeAmount: null, otherIncomeFor: '' },
  members: [{ name: 'A A', relationship: 'self', sex: 'F', age: 40, pants: '', shirtTop: '', underwear: '', socks: '', diapers: '', gifts: '' }],
  goodDeed: 'x', seasonYear: 2026, submittedAt: '2026-10-01T00:00:00Z', householdType: 'family',
};

describe('straggler numbers', () => {
  let db: D1Database; let dispose: () => Promise<void>;
  beforeAll(async () => { ({ db, dispose } = await getTestDb()); });
  afterAll(async () => { await dispose(); });

  it('next free starts at the block base when the block is empty', async () => {
    expect(await nextFreeInBlock(db, 2026, 2400)).toBe(2400);
  });

  it('skips numbers held by deleted applications (never reused)', async () => {
    const gone = await insertApplication(db, { ...app, firstName: 'Gone' });
    expect((await setPuNumber(db, gone, 2026, 2411)).ok).toBe(true);
    await softDeleteApplication(db, gone, '2026-12-01T00:00:00Z');
    expect(await nextFreeInBlock(db, 2026, 2400)).toBe(2412);
    const holder = await puHolder(db, 2026, 2411);
    expect(holder).toMatchObject({ id: gone, first_name: 'Gone', deleted: true });
    expect(await puHolder(db, 2026, 2499)).toBeNull();
  });

  it('gives a town-numbered family the next 2400s number and ticks straggler', async () => {
    const fam = await insertApplication(db, app);
    expect(await assignPuNumber(db, fam, 2026)).toBe(800); // Lancaster town number
    expect(await giveNextStragglerNumber(db, fam, 2026)).toBe(2412);
    const row = await db.prepare('SELECT pu_number, straggler FROM applications WHERE id = ?').bind(fam).first<{ pu_number: number; straggler: number }>();
    expect(row).toEqual({ pu_number: 2412, straggler: 1 });
    // a second family gets the following number, no clash
    const fam2 = await insertApplication(db, app);
    expect(await giveNextStragglerNumber(db, fam2, 2026)).toBe(2413);
  });

  it('returns null and changes nothing when the 2400s are full', async () => {
    const filler = await insertApplication(db, app);
    expect((await setPuNumber(db, filler, 2026, 2499)).ok).toBe(true);
    const fam = await insertApplication(db, app);
    expect(await giveNextStragglerNumber(db, fam, 2026)).toBeNull();
    const row = await db.prepare('SELECT pu_number, straggler FROM applications WHERE id = ?').bind(fam).first<{ pu_number: number | null; straggler: number }>();
    expect(row).toEqual({ pu_number: null, straggler: 0 });
    expect(await nextFreeInBlock(db, 2026, 2400)).toBeNull();
  });
});

describe('sameNameApplications', () => {
  let db: D1Database; let dispose: () => Promise<void>;
  beforeAll(async () => { ({ db, dispose } = await getTestDb()); });
  afterAll(async () => { await dispose(); });
  it('finds another live application with the same name, ignoring case and deleted rows', async () => {
    const { sameNameApplications } = await import('../src/lib/db');
    const a1 = await insertApplication(db, { ...app, firstName: 'Cass', lastName: 'Sample' });
    const a2 = await insertApplication(db, { ...app, firstName: 'cass ', lastName: 'SAMPLE' });
    const a3 = await insertApplication(db, { ...app, firstName: 'Cass', lastName: 'Sample' });
    await softDeleteApplication(db, a3, '2026-12-01T00:00:00Z');
    await insertApplication(db, { ...app, firstName: 'Other', lastName: 'Sample' });
    const found = await sameNameApplications(db, 2026, a1, 'Cass', 'Sample');
    expect(found.map((r) => r.id)).toEqual([a2]);
  });
});
