import { type ISO, weekOf } from './dates.ts';
import { type Ctx, DEFAULT_PLAN, type PersonalEvent, type PlanSettings, type Shift } from './planning.ts';
import { DEFAULT_REMINDERS, type ReminderPref } from './reminders.ts';
// deno-lint-ignore-file no-explicit-any
/** Assemble les lignes de la base en contexte de planning. Utilisé à l'identique par l'app et par le serveur. */
export function planSettings(s: any): PlanSettings {
  return { commute_min: s?.commute_min ?? DEFAULT_PLAN.commute_min, sleep: { ...DEFAULT_PLAN.sleep, ...(s?.sleep ?? {}) }, sport_minutes: s?.sport?.minutes ?? DEFAULT_PLAN.sport_minutes, sport_rest_days: s?.sport?.rest_days ?? DEFAULT_PLAN.sport_rest_days };
}
export function loadCtx(settings: any, shifts: Shift[], events: PersonalEvent[], prefs: ReminderPref[], lists: { list: string; date: ISO; finished: boolean }[]) {
  const ctx: Ctx = { settings: planSettings(settings), events, shifts: Object.fromEntries(shifts.map((s) => [s.date, s])) };
  const reminderPrefs = DEFAULT_REMINDERS.map((d) => ({ ...d, ...(prefs.find((p) => p.id === d.id) ?? {}) }));
  const weekDone = (d: ISO) => { const w = weekOf(d), f = (l: string) => lists.find((x) => x.list === l && x.finished && x.date >= w[0] && x.date <= w[6])?.date ?? null; return { shower: f('shower'), batch: f('batch') }; };
  const k = settings?.compagnon ?? {}, nom: string | undefined = k.cache ? undefined : k.nom || 'Petit Bout';
  return { ctx, reminderPrefs, weekDone, nom };
}
