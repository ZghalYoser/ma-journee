import { expect, test } from 'vitest';
import { encouragement, temps } from '../../src/lib/coach.ts';
import { raconte } from '../../src/lib/bilan.ts';
import { remindersFor, DEFAULT_REMINDERS } from '@shared/reminders.ts';
import { DEFAULT_PLAN, inSleep, type Ctx } from '@shared/planning.ts';
test('compte de 1 à 4 et encouragements sans jugement', () => { expect([0, 1.1, 2.1, 3.2, 4.2].map((x) => temps(x))).toEqual([1, 2, 3, 4, 1]); for (let i = 0; i < 20; i++) for (const d of [true, false]) expect(encouragement(i, d)).not.toMatch(/poids|gras|maigr|mince|calorie|kilo/i); });
test('bilan : raconte ou rassure', () => { const w = ['2026-12-28', '2026-12-29']; expect(raconte([], w)[0]).toContain('calme'); expect(raconte([{ universe: 'sport', date: w[0] }, { universe: 'sport', date: w[1] }, { universe: 'cuisine', date: '2026-12-01' }], w)).toEqual(['Tu as bougé 2 fois.']); });
test('mot doux et bilan : le compagnon signe, jamais pendant le sommeil, bilan le dimanche seulement', () => {
  const S = (date: string, kind: string, starts: string | null, ends: string | null) => ({ id: date, date, kind, starts, ends }) as never, c: Ctx = { settings: DEFAULT_PLAN, events: [], shifts: { '2027-01-02': S('2027-01-02', 'nuit', '21:00', '07:00'), '2027-01-03': S('2027-01-03', 'apresmidi', '14:00', '21:00') } };
  const l = remindersFor('2027-01-03', DEFAULT_REMINDERS, [], c, 'Louna'); expect(l.map((r) => r.category)).toEqual(expect.arrayContaining(['mot', 'bilan'])); for (const r of l) { expect(r.title).toBe('Louna'); expect(inSleep('2027-01-03', r.min, c)).toBe(false); } const b = l.find((r) => r.category === 'bilan')!; expect(b.min < 840 || b.min >= 1260).toBe(true); expect(l.find((r) => r.category === 'mot')!.body).toMatch(/nuit/);
  expect(remindersFor('2027-01-02', DEFAULT_REMINDERS, [], c).some((r) => r.category === 'bilan')).toBe(false);
});
