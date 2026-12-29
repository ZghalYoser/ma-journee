import { lireTexte, versIngredients } from './libre.ts';
import { catalog } from './kitchen.ts';
import { miniature } from './liens.ts';
import { useEffect, useMemo, useState } from 'react';
import { loadCtx } from '@shared/context.ts';
import { addDays, localNow, mondayOf, toHM, type ISO } from '@shared/dates.ts';
import { DEFAULT_HOURS, DEFAULT_PLAN, mergeDay, propose, type DayItem, type DayRow, type PersonalEvent, type Shift, type ShiftKind } from '@shared/planning.ts';
import type { ReminderPref } from '@shared/reminders.ts';
import { RECIPES, type Recipe } from '../data/kitchen.ts';
import { buildProgram, WEEK_ZONES, type Zone } from '../data/sport.ts';
import { dow } from '@shared/dates.ts';
import { getState, patch, save, toast, useRows, useStore, type Row, type State } from './store.ts';
import type { StockRow } from './kitchen.ts';

export interface Settings { id: 'me'; display_name: string; avatar: string | null; onboarded: boolean; timezone: string; home_city: string; home_lat: number; home_lon: number; work_city: string; commute_min: number; persons: number; hours: Record<string, [string, string]>; sleep: Partial<typeof DEFAULT_PLAN.sleep>; shift_codes: Record<string, ShiftKind>; sport: { minutes?: number; rest_days?: number[]; energy?: 'douce' | 'normale'; gear?: boolean; voice?: boolean; goal?: number; music?: boolean; why?: string; why_photo?: string | null }; wellbeing: { minutes?: number; budget?: 'gratuit' | 'petit' | null }; garden: { threshold?: number }; reduced_motion: boolean; compagnon: { nom?: string; cache?: boolean; vus?: string[] } }
export const BASE_SETTINGS: Settings = { id: 'me', display_name: '', avatar: null, onboarded: false, timezone: 'Europe/Paris', home_city: 'Nice', home_lat: 43.7102, home_lon: 7.262, work_city: 'Monaco', commute_min: 45, persons: 2, hours: {}, sleep: {}, shift_codes: {}, sport: {}, wellbeing: {}, garden: {}, reduced_motion: false, compagnon: {} };
export const settingsOf = (s: State = getState()): Settings => ({ ...BASE_SETTINGS, ...(s.rows.settings[0] as unknown as Settings | undefined) });
export const useSettings = () => settingsOf(useStore());
export const setSettings = (p: Partial<Settings>) => patch('settings', 'me', p, BASE_SETTINGS as unknown as Row);
export const hoursOf = (k: ShiftKind, s = settingsOf()): [string, string] => s.hours[k] ?? DEFAULT_HOURS[k] ?? ['09:00', '17:00'];
export function useNow() { const tz = useSettings().timezone, [n, set] = useState(() => localNow(tz)); useEffect(() => { const f = () => set(localNow(tz)); f(); const i = setInterval(f, 30000); document.addEventListener('visibilitychange', f); return () => { clearInterval(i); document.removeEventListener('visibilitychange', f); }; }, [tz]); return n; }
export const today = () => localNow(settingsOf().timezone).date;
export const ctxOf = (s: State) => loadCtx(settingsOf(s), s.rows.shifts as unknown as Shift[], s.rows.events as unknown as PersonalEvent[], s.rows.reminders as unknown as ReminderPref[], s.rows.checklists as never);
export function dayItems(date: ISO, s: State = getState()): DayItem[] {
  const { ctx, weekDone } = ctxOf(s), d = sportOf(date, s);
  return mergeDay(date, propose(date, ctx, weekDone(date)).map((p) => (p.key === 'sport' && p.title === 'Pilates' ? { ...p, title: d.title } : p)), s.rows.day_items as unknown as DayRow[], date < localNow(settingsOf(s).timezone).date);
}
export const useDay = (date: ISO) => { const s = useStore(); return useMemo(() => dayItems(date, s), [date, s.rows]); };
/** Séance du jour : rotation simple, plus douce autour des nuits, sauf choix personnel. */
export function sportOf(date: ISO, s: State = getState()) {
  const st = settingsOf(s).sport, row = s.rows.day_items.find((r) => r.date === date && r.key === 'sport' && r.ref), sh = s.rows.shifts, night = [date, addDays(date, -1)].some((d) => sh.find((x) => x.id === d)?.kind === 'nuit');
  if (row?.ref) { const [z, m, e, g] = String(row.ref).split('|'); return buildProgram(z as Zone, +m, e as 'douce', g === '1'); }
  return buildProgram(WEEK_ZONES[dow(date)], st.minutes ?? 10, night ? 'douce' : st.energy ?? 'normale', !!st.gear);
}
export const isSportRest = (date: ISO, s: State = getState()) => (settingsOf(s).sport.rest_days ?? DEFAULT_PLAN.sport_rest_days).includes(dow(date)) && !s.rows.day_items.some((r) => r.date === date && r.key === 'sport' && r.ref);
export const uid = () => crypto.randomUUID().slice(0, 13);

/* ---------- Journée ---------- */
export function setItem(date: ISO, it: DayItem, p: Partial<DayRow>) {
  const id = `${date}:${it.key}`, cur = getState().rows.day_items.find((r) => r.id === id);
  save('day_items', { date, key: it.key, kind: it.kind, title: it.title, minutes: it.dur, time: it.pinned && it.min !== null ? toHM(it.min) : null, status: it.status, moved_to: null, custom: it.custom, ref: it.ref, ...cur, ...p, id });
}
const UNI: Record<string, [Universe, string] | undefined> = { sport: ['sport', 'sport'], soir: ['beaute', 'beaute:soir'], shower: ['beaute', 'beaute:shower'], tenue: ['perso', 'perso:tenue'], plaisir: ['perso', 'perso:plaisir'], repas: ['cuisine', 'cuisine:repas'], batch: ['cuisine', 'cuisine:batch'] };
export function finishItem(date: ISO, it: DayItem) { setItem(date, it, { status: 'done' }); const u = UNI[it.kind]; if (u && it.key === it.kind) complete(u[0], `${u[1]}:${date}`, it.title, date); }
/** Marque la suggestion correspondante comme faite quand l'activité se termine ailleurs. */
export function markDone(date: ISO, key: string) { const it = dayItems(date).find((i) => i.key === key); if (it && it.status !== 'done') setItem(date, it, { status: 'done' }); }
export function moveItem(date: ISO, it: DayItem, to: ISO, time: string | null) {
  if (to === date) return setItem(date, it, { time, status: 'active' });
  setItem(date, it, { status: 'moved', moved_to: to });
  const taken = getState().rows.day_items.some((r) => r.id === `${to}:${it.key}`) || dayItems(to).some((i) => i.key === it.key), key = taken ? `${it.key}-${uid()}` : it.key;
  save('day_items', { id: `${to}:${key}`, date: to, key, kind: it.kind, title: it.title, minutes: it.dur, time, status: 'active', moved_to: null, custom: true, ref: it.ref });
}
export function addFree(date: ISO, title: string, time: string | null, minutes = 15, kind: DayRow['kind'] = 'libre', ref: string | null = null) { const key = `libre-${uid()}`; save('day_items', { id: `${date}:${key}`, date, key, kind, title, minutes, time, status: 'active', moved_to: null, custom: true, ref }); }
/** Change un shift. Les suggestions déjà passées aujourd'hui gardent leur heure ; seules les suivantes sont recalculées. */
export function writeShifts(list: Shift[], source = 'manuel') {
  const now = localNow(settingsOf().timezone), before = list.some((s) => s.date === now.date || s.date === addDays(now.date, 1)) ? dayItems(now.date) : [];
  for (const s of list) save('shifts', { id: s.date, date: s.date, kind: s.kind, starts: s.starts, ends: s.ends, source });
  const after = before.length ? dayItems(now.date) : [];
  for (const i of before) if (i.min !== null && i.min <= now.min && !i.pinned && after.find((a) => a.key === i.key)?.min !== i.min) setItem(now.date, i, { time: toHM(i.min) });
}
/* ---------- Jardin ---------- */
export type Universe = 'beaute' | 'sport' | 'cuisine' | 'spirituel' | 'perso';
export const FLOWERS: Record<Universe, { item: string; name: string; poss: string; label: string }> = { beaute: { item: 'tulipe', name: 'Tulipe', poss: 'Ma tulipe', label: 'Beauté' }, sport: { item: 'tournesol', name: 'Tournesol', poss: 'Mon tournesol', label: 'Sport' }, cuisine: { item: 'marguerite', name: 'Marguerite', poss: 'Ma marguerite', label: 'Cuisine' }, spirituel: { item: 'lavande', name: 'Lavande', poss: 'Ma lavande', label: 'Moments spirituels' }, perso: { item: 'rose', name: 'Rose', poss: 'Ma rose', label: 'Développement personnel' } };
export const STAGES = ['Plantation', 'Pousse', 'Bouton', 'Floraison'];
export const threshold = (s = settingsOf()) => s.garden.threshold ?? 5;
export function growth(u: Universe, s: State) { const n = s.rows.activities.filter((a) => a.universe === u).length, fl = s.rows.garden.filter((g) => g.kind === 'fleur' && g.item === FLOWERS[u].item), used = fl.reduce((a, g) => a + g.cost, 0), t = threshold(settingsOf(s)), left = Math.max(0, n - used); return { left, total: t, flowers: fl.length, stage: Math.min(2, Math.floor((left / t) * 3)) }; }
const SPOTS: Record<Universe, [number, number][]> = { beaute: [[24, 83], [33, 82], [16, 84], [40, 80]], sport: [[80, 66], [90, 60], [71, 64], [62, 60]], cuisine: [[12, 94], [30, 97], [44, 92], [55, 96]], spirituel: [[53, 66], [45, 65], [61, 67], [68, 72]], perso: [[70, 86], [80, 92], [62, 80], [90, 96]] };
/** Une activité = un identifiant unique : un double appui ne compte jamais deux fois. Les fleurs acquises ne sont jamais reprises. */
export function complete(u: Universe, id: string, label: string, date = today()): boolean {
  if (getState().rows.activities.some((a) => a.id === id)) return false;
  save('activities', { id, date, universe: u, label }); const g = growth(u, getState());
  if (g.left >= g.total) { const n = g.flowers + 1, sp = SPOTS[u][(n - 1) % 4], j = Math.floor((n - 1) / 4) * 3; save('garden', { id: `fleur:${u}:${n}`, kind: 'fleur', item: FLOWERS[u].item, cost: g.total, x: Math.min(94, sp[0] + j), y: Math.max(55, sp[1] - j), placed: true }); toast(`${FLOWERS[u].name} en fleur dans ton jardin.`); }
  return true;
}
/* ---------- Cuisine, favoris ---------- */
export const recipesOf = (s: State): Recipe[] => { const cat = catalog(s.rows.stock as unknown as StockRow[]); return [...RECIPES, ...s.rows.recipes.map((r) => { const lignes = typeof r.ingredients_text === 'string' ? lireTexte(r.ingredients_text, cat) : null; return { ...r, ...(lignes && { lignes, libre: true, ingredients: versIngredients(lignes) }), photo: r.photo || miniature(r.link) || '', custom: true } as unknown as Recipe; })]; };
export const useRecipes = () => { const s = useStore(); return useMemo(() => recipesOf(s), [s.rows.recipes, s.rows.stock]); };
export const haveOf = (stock: StockRow[]) => new Set(stock.filter((x) => x.available).map((x) => x.id));
export const useHave = () => { const st = useRows<StockRow>('stock'); return useMemo(() => haveOf(st), [st]); };
export const curWeek = () => mondayOf(today());
export const useFav = (type: string, ref: string) => useRows('favorites').some((f) => f.id === `${type}:${ref}`);
export { patch, save };
