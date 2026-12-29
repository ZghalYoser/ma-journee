import { addDays, dow, type ISO, toMin, weekOf } from './dates.ts';

export type ShiftKind = 'matin' | 'apresmidi' | 'nuit' | 'repos' | 'autre';
export interface Shift { date: ISO; kind: ShiftKind; starts: string | null; ends: string | null }
export interface PersonalEvent { id: string; date: ISO; title: string; starts: string; ends: string }
export interface SleepRange { start: string; end: string }
export interface PlanSettings {
  commute_min: number;
  sleep: Record<'defaut' | 'matin' | 'apresmidi' | 'nuit', SleepRange>;
  sport_minutes: number;
  sport_rest_days: number[];
}
export const DEFAULT_HOURS: Record<string, [string, string]> = { matin: ['07:00', '14:00'], apresmidi: ['14:00', '21:00'], nuit: ['21:00', '07:00'] };
export const DEFAULT_PLAN: PlanSettings = {
  commute_min: 45,
  sleep: { defaut: { start: '23:00', end: '07:30' }, matin: { start: '22:00', end: '05:15' }, apresmidi: { start: '00:00', end: '08:30' }, nuit: { start: '08:30', end: '15:30' } },
  sport_minutes: 10,
  sport_rest_days: [4],
};
export type ItemKind = 'douaa' | 'sport' | 'tenue' | 'soir' | 'shower' | 'batch' | 'plaisir' | 'repas' | 'libre';
/** min : minutes depuis minuit du jour (peut dépasser 1440), null = sans heure */
export interface Proposal { key: string; kind: ItemKind; title: string; min: number | null; dur: number }
export interface DayRow {
  id: string; date: ISO; key: string; kind: ItemKind; title: string; minutes: number;
  time: string | null; status: 'active' | 'done' | 'skipped' | 'deleted' | 'moved'; moved_to: ISO | null; custom: boolean; ref: string | null;
}
export interface DayItem extends Proposal { status: DayRow['status']; custom: boolean; pinned: boolean; ref: string | null }
export interface Ctx { shifts: Record<ISO, Shift | undefined>; events: PersonalEvent[]; settings: PlanSettings }
type Iv = { a: number; b: number; type: 'travail' | 'trajet' | 'sommeil' | 'evenement' };

export function shiftInterval(s?: Shift): { a: number; b: number } | null {
  if (!s || s.kind === 'repos' || !s.starts || !s.ends) return null;
  const a = toMin(s.starts); let b = toMin(s.ends);
  if (b <= a) b += 1440;
  return { a, b };
}
export const isNight = (s?: Shift) => { const i = shiftInterval(s); return !!i && i.b >= 1440 + 180; };

/** Sommeil principal qui suit la journée `date`, en minutes relatives à minuit de `date`. */
export function sleepAfter(date: ISO, c: Ctx): { a: number; b: number } {
  const cur = c.shifts[date], next = c.shifts[addDays(date, 1)];
  const w = shiftInterval(cur), nw = shiftInterval(next), { commute_min: tr, sleep } = c.settings;
  const night = isNight(cur);
  const cfg = night ? sleep.nuit : nw && nw.a < 10 * 60 ? sleep.matin : w && w.b >= 20 * 60 ? sleep.apresmidi : sleep.defaut;
  let a = toMin(cfg.start), b = toMin(cfg.end);
  if (night) a += 1440; else if (a < 12 * 60) a += 1440;
  while (b <= a) b += 1440;
  if (w && a < w.b + tr + 30) { const d = b - a; a = w.b + tr + 30; if (night) b = a + d; }
  if (nw) b = Math.min(b, 1440 + nw.a - tr - 45);
  if (b < a) b = a;
  return { a, b };
}

/** Tout ce qui occupe la journée : travail, trajets, sommeil, événements. */
export function busy(date: ISO, c: Ctx): Iv[] {
  const out: Iv[] = [];
  for (const d of [-2, -1, 0, 1]) {
    const day = addDays(date, d), off = d * 1440, w = shiftInterval(c.shifts[day]), t = c.settings.commute_min;
    if (w) out.push({ a: w.a + off - t, b: w.a + off, type: 'trajet' }, { a: w.a + off, b: w.b + off, type: 'travail' }, { a: w.b + off, b: w.b + off + t, type: 'trajet' });
    if (d < 1) { const s = sleepAfter(day, c); out.push({ a: s.a + off, b: s.b + off, type: 'sommeil' }); }
    for (const e of c.events) if (e.date === day) {
      const a = toMin(e.starts); let b = toMin(e.ends); if (b <= a) b += 1440;
      out.push({ a: a + off, b: b + off, type: 'evenement' });
    }
  }
  return out.filter((i) => i.b > 0 && i.a < 1800 && i.b > i.a).sort((x, y) => x.a - y.a);
}
export const inSleep = (date: ISO, min: number, c: Ctx) => busy(date, c).some((i) => i.type === 'sommeil' && min >= i.a && min < i.b);

/** Créneau libre le plus proche de `pref`, au quart d'heure, sinon null. */
export function place(pref: number, dur: number, lo: number, hi: number, occ: { a: number; b: number }[]): number | null {
  const ok = (m: number) => m >= lo && m + dur <= hi && !occ.some((o) => m < o.b && m + dur > o.a);
  const p = Math.round(pref / 15) * 15;
  for (let d = 0; d <= 1440; d += 15) { if (ok(p + d)) return p + d; if (ok(p - d)) return p - d; }
  return null;
}

/** Paires de jours dont les horaires se chevauchent (ou s'enchaînent sans aucune pause). */
export function conflicts(shifts: Shift[]): [ISO, ISO][] {
  const m = Object.fromEntries(shifts.map((s) => [s.date, s]));
  return shifts.flatMap((s) => {
    const i = shiftInterval(s), n = addDays(s.date, 1), j = shiftInterval(m[n]);
    return i && j && i.b >= j.a + 1440 ? [[s.date, n] as [ISO, ISO]] : [];
  });
}

export function propose(date: ISO, c: Ctx, weekDone: { shower?: ISO | null; batch?: ISO | null } = {}): Proposal[] {
  const cur = c.shifts[date], next = c.shifts[addDays(date, 1)], prev = c.shifts[addDays(date, -1)];
  const w = shiftInterval(cur), t = c.settings.commute_min, night = isNight(cur), afterNight = isNight(prev);
  const occ: { a: number; b: number }[] = busy(date, c);
  const wake = Math.max(0, sleepAfter(addDays(date, -1), c).b - 1440);
  const bed = sleepAfter(date, c).a;
  const end = night ? w!.a - t : bed;
  const out: Proposal[] = [{ key: 'douaa', kind: 'douaa', title: 'Douaa du jour', min: null, dur: 0 }];
  const add = (key: string, kind: ItemKind, title: string, dur: number, pref: number | null, lo = 0, hi = end) => {
    const min = pref === null ? null : place(pref, dur, lo, hi, occ);
    if (min !== null) occ.push({ a: min, b: min + dur });
    out.push({ key, kind, title, min, dur });
  };
  const sm = c.settings.sport_minutes, sport = !c.settings.sport_rest_days.includes(dow(date));
  const nw = shiftInterval(next), needOutfit = !!nw && !isNight(next) && !night;

  if (!cur) { // jour non renseigné : ni travail ni repos supposés, donc aucune heure inventée
    if (sport) add('sport', 'sport', 'Pilates', sm, null);
    if (needOutfit) add('tenue', 'tenue', 'Tenue de demain', 10, null);
    add('soir', 'soir', 'Routine du soir', 20, null);
    return out;
  }
  if (afterNight) add('soir', 'soir', 'Soins avant de dormir', 20, sleepAfter(addDays(date, -1), c).a - 1440 - 30, 0, sleepAfter(addDays(date, -1), c).a - 1440);
  else if (!night) add('soir', 'soir', 'Routine du soir', 20, bed - 60, w ? w.b + t : wake, bed);
  if (needOutfit) add('tenue', 'tenue', 'Tenue de demain', 10, bed - 120, w ? w.b + t : wake, bed);
  if (w && !night && w.a < 10 * 60) {
    if (sport) add('sport', 'sport', 'Pilates', sm, Math.max(16 * 60, w.b + t + 30), w.b + t);
  } else if (w) {
    add('repas', 'repas', 'Repas à emporter', 20, w.a - t - 30, wake + 30, w.a - t);
    if (sport) add('sport', 'sport', 'Pilates', sm, night ? Math.max(17 * 60, wake + 90) : 10 * 60 + 30, wake + 30, w.a - t);
  } else {
    const rest = weekOf(date).filter((d) => c.shifts[d]?.kind === 'repos');
    if (sport) add('sport', 'sport', afterNight ? 'Étirements doux' : 'Pilates', sm, Math.max(10 * 60 + 30, wake + 90), wake + 30);
    if ((weekDone.shower ?? date) === date && rest[0] === date) add('shower', 'shower', 'Everything Shower', 60, Math.max(17 * 60, wake + 90), wake + 30);
    if ((weekDone.batch ?? date) === date && (rest[1] ?? rest[0]) === date) add('batch', 'batch', 'Batch cooking', 90, Math.max(11 * 60, wake + 90), wake + 30);
    add('plaisir', 'plaisir', 'Petit plaisir', 30, Math.max(15 * 60 + 30, wake + 60), wake + 30);
  }
  return out;
}

/** Applique les choix de la personne. Un créneau libéré n'est jamais rempli par autre chose. */
export function mergeDay(date: ISO, proposals: Proposal[], rows: DayRow[], past = false): DayItem[] {
  const by = new Map(rows.filter((r) => r.date === date).map((r) => [r.key, r]));
  const out: DayItem[] = [];
  for (const p of past ? [] : proposals) {
    const r = by.get(p.key); by.delete(p.key);
    if (r && (r.status === 'deleted' || r.status === 'moved')) continue;
    out.push({ ...p, kind: r?.kind ?? p.kind, title: r?.title ?? p.title, dur: r?.minutes ?? p.dur, min: r?.time ? toMin(r.time) : p.min, status: r?.status ?? 'active', custom: r?.custom ?? false, pinned: !!r?.time, ref: r?.ref ?? null });
  }
  for (const r of by.values()) if (r.status !== 'deleted' && r.status !== 'moved')
    out.push({ key: r.key, kind: r.kind, title: r.title, dur: r.minutes, min: r.time ? toMin(r.time) : null, status: r.status, custom: r.custom, pinned: !!r.time, ref: r.ref });
  return out.sort((a, b) => (a.min ?? -1) - (b.min ?? -1));
}
