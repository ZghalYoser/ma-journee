import { describe, expect, it } from 'vitest';
import { addDays, localNow, toMin } from '@shared/dates.ts';
import { conflicts, Ctx, DayRow, DEFAULT_HOURS, DEFAULT_PLAN, inSleep, mergeDay, propose, Shift, ShiftKind, sleepAfter } from '@shared/planning.ts';
import { DEFAULT_REMINDERS, dueNow, remindersFor } from '@shared/reminders.ts';
const MON = '2026-12-28';
const ctx = (k: (ShiftKind | null)[], from = MON): Ctx => ({ events: [], settings: DEFAULT_PLAN, shifts: Object.fromEntries(k.flatMap((x, i) => x ? [[addDays(from, i), { date: addDays(from, i), kind: x, starts: DEFAULT_HOURS[x]?.[0] ?? null, ends: DEFAULT_HOURS[x]?.[1] ?? null } as Shift]] : [])) });
const get = (d: string, c: Ctx, k: string) => propose(d, c).find((p) => p.key === k);
const all = DEFAULT_REMINDERS.map((r) => ({ ...r, enabled: true, per_day: r.id === 'eau' ? 6 : 1 }));
describe('propositions selon le shift', () => {
  it('matin 7–14 : comme la maquette, 16 h Pilates, 20 h tenue, 21 h routine ; rien avant le départ', () => {
    const c = ctx(['matin', 'matin', 'matin']), p = propose(addDays(MON, 1), c);
    expect(Object.fromEntries(p.map((x) => [x.key, x.min]))).toEqual({ douaa: null, soir: 1260, tenue: 1200, sport: 960 });
  });
  it('après-midi : sport et repas avant le départ, soins après le retour', () => {
    const c = ctx(['apresmidi', 'apresmidi']);
    expect(get(MON, c, 'sport')!.min).toBeLessThan(13 * 60 + 15); expect(get(MON, c, 'repas')!.min! + 20).toBeLessThanOrEqual(13 * 60 + 15);
    expect(get(MON, c, 'soir')!.min).toBeGreaterThanOrEqual(21 * 60 + 45);
  });
  it('nuit : activités après le réveil, soins avant le sommeil réel', () => {
    const c = ctx(['nuit', 'nuit', 'repos']), tue = addDays(MON, 1);
    expect(get(tue, c, 'sport')!.min).toBeGreaterThanOrEqual(toMin('15:30')); expect(get(tue, c, 'soir')!.min).toBe(480);
  });
  it('nuit du lundi : mardi reste protégé même marqué repos', () => {
    const c = ctx(['nuit', 'repos']), tue = addDays(MON, 1);
    expect(sleepAfter(MON, c)).toEqual({ a: 1440 + 510, b: 1440 + 930 }); expect(inSleep(tue, 12 * 60, c)).toBe(true);
    for (const p of propose(tue, c)) if (p.min !== null) for (let m = p.min; m < p.min + p.dur; m++) expect(inSleep(tue, m, c)).toBe(false);
  });
  it('jour non renseigné : pas un repos, aucune heure inventée', () => {
    const p = propose(MON, ctx([null])); expect(p.every((x) => x.min === null)).toBe(true); expect(p.some((x) => ['shower', 'batch', 'plaisir'].includes(x.key))).toBe(false);
  });
  it('sans place libre, la suggestion reste sans heure', () => {
    const c = ctx(['matin']); c.events = [{ id: 'e', date: MON, title: 'x', starts: '14:30', ends: '23:30' }]; expect(get(MON, c, 'sport')!.min).toBeNull();
  });
  it('un seul Everything Shower par semaine, sur un repos', () => {
    const c = ctx(['matin', 'repos', 'repos', 'matin', 'repos', 'matin', 'matin']);
    expect([0, 1, 2, 3, 4, 5, 6].filter((i) => get(addDays(MON, i), c, 'shower'))).toEqual([1]); expect(propose(addDays(MON, 1), c, { shower: MON }).some((x) => x.key === 'shower')).toBe(false);
  });
  it('détecte les shifts qui se chevauchent', () => { expect(conflicts(Object.values(ctx(['nuit', 'matin', 'apresmidi']).shifts) as Shift[])).toEqual([[MON, addDays(MON, 1)]]); });
});
describe('modifications personnelles', () => {
  const row = (o: Partial<DayRow>): DayRow => ({ id: 'x', date: MON, key: 'sport', kind: 'sport', title: 'Pilates', minutes: 10, time: null, status: 'active', moved_to: null, custom: false, ref: null, ...o });
  it('passer ne remplit jamais le créneau libéré, et le choix survit au changement de shift', () => {
    const a = mergeDay(MON, propose(MON, ctx(['matin'])), [row({ status: 'skipped' })]), b = mergeDay(MON, propose(MON, ctx(['repos'])), [row({ status: 'skipped' })]);
    expect(a.find((i) => i.key === 'sport')!.status).toBe('skipped'); expect(b.find((i) => i.key === 'sport')!.status).toBe('skipped'); expect(a.filter((i) => i.min === 960)).toHaveLength(1);
  });
  it('heure choisie conservée quand le planning change', () => { for (const k of ['matin', 'repos'] as const) expect(mergeDay(MON, propose(MON, ctx([k])), [row({ time: '18:30' })]).find((i) => i.key === 'sport')!.min).toBe(1110); });
});
describe('rappels', () => {
  const rem = (c: Ctx) => (d: string) => remindersFor(d, all, mergeDay(d, propose(d, c), []), c);
  it('aucun rappel pendant le sommeil, quel que soit l’enchaînement, y compris après minuit', () => {
    const K: (ShiftKind | null)[] = ['matin', 'apresmidi', 'nuit', 'repos', null];
    for (const a of K) for (const b of K) for (const d of K) { const c = ctx([a, b, d]); for (let i = -1; i < 4; i++) for (const r of rem(c)(addDays(MON, i))) expect(inSleep(r.date, r.min, c), `${a}/${b}/${d} ${r.id} ${r.min}`).toBe(false); }
  });
  it('même avec une heure fixée à 3 h du matin', () => { const c = ctx(['matin', 'matin']); expect(remindersFor(MON, [{ ...all[0], time: '03:00', per_day: 1 }], [], c)).toEqual([]); });
  it('échéance : fenêtre de 10 minutes, pas de rattrapage tardif', () => {
    const c = ctx(['matin', 'matin']); const at = (m: number) => dueNow({ date: MON, min: m }, rem(c)).map((r) => r.category);
    expect(at(1200)).toContain('tenue'); expect(at(1209)).toContain('tenue'); expect(at(1210)).not.toContain('tenue'); expect(at(1199)).not.toContain('tenue');
  });
  it('changement d’heure : 28 mars et 25 octobre 2027', () => {
    expect(localNow('Europe/Paris', new Date('2027-03-28T00:59:00Z'))).toEqual({ date: '2027-03-28', min: 119 }); expect(localNow('Europe/Paris', new Date('2027-03-28T01:00:00Z'))).toEqual({ date: '2027-03-28', min: 180 });
    expect(localNow('Europe/Paris', new Date('2026-10-25T01:00:00Z')).min).toBe(120); expect(localNow('Europe/Paris', new Date('2026-10-24T22:30:00Z'))).toEqual({ date: '2026-10-25', min: 30 });
  });
});
