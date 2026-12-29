import { addDays, dow, type ISO, toMin } from './dates.ts';
import { type Ctx, type DayItem, inSleep, shiftInterval, sleepAfter } from './planning.ts';

export type ReminderCat = 'eau' | 'tenue' | 'soir' | 'douaa' | 'sport' | 'plaisir' | 'mot' | 'bilan';
export interface ReminderPref { id: ReminderCat; enabled: boolean; time: string | null; per_day: number; frequency: 'jours' | 'travail' | 'repos' | 'hebdo'; weekday: number }
export const DEFAULT_REMINDERS: ReminderPref[] = [
  { id: 'eau', enabled: true, time: null, per_day: 3, frequency: 'jours', weekday: 0 },
  { id: 'tenue', enabled: true, time: null, per_day: 1, frequency: 'jours', weekday: 0 },
  { id: 'soir', enabled: true, time: null, per_day: 1, frequency: 'jours', weekday: 0 },
  { id: 'douaa', enabled: false, time: null, per_day: 1, frequency: 'jours', weekday: 0 },
  { id: 'sport', enabled: false, time: null, per_day: 1, frequency: 'jours', weekday: 0 },
  { id: 'plaisir', enabled: false, time: null, per_day: 1, frequency: 'repos', weekday: 0 },
  { id: 'mot', enabled: true, time: null, per_day: 1, frequency: 'jours', weekday: 0 },
  { id: 'bilan', enabled: true, time: null, per_day: 1, frequency: 'hebdo', weekday: 6 },
];
export interface Reminder { id: string; category: ReminderCat; date: ISO; min: number; title: string; body: string; url: string }
const hour = (m: number) => `${Math.floor((m / 60) % 24)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
const WATER = ['Une petite pause pour boire un peu d’eau ?', 'Un verre d’eau, juste pour toi.', 'Petite pause, pense à boire un peu d’eau.'];

const MOTS = ['Coucou. Je pense à toi, passe une belle journée.', 'Bonjour toi. Un pas à la fois, ça suffit.', 'Prends une grande respiration. Tu fais déjà beaucoup.', 'Coucou. Garde un petit moment rien que pour toi aujourd’hui.', 'Tu as le droit d’aller doucement aujourd’hui.', 'Bonjour. Je suis là si tu veux un coup de main.', 'Une belle journée à toi. Je garde ta liste, tu gardes ton sourire.'];
/** Rappels d'une journée. `nom` : le compagnon signe ses messages. Rien pendant le sommeil ; un identifiant stable empêche les doublons. */
export function remindersFor(date: ISO, prefs: ReminderPref[], items: DayItem[], c: Ctx, nom?: string): Reminder[] {
  const out: Reminder[] = [], sh = c.shifts[date];
  const wake = Math.max(0, sleepAfter(addDays(date, -1), c).b - 1440), bed = Math.min(sleepAfter(date, c).a, 1440 + 60);
  for (const p of prefs) {
    if (!p.enabled) continue;
    if (p.frequency === 'travail' && !shiftInterval(sh)) continue;
    if (p.frequency === 'repos' && sh?.kind !== 'repos') continue;
    if (p.frequency === 'hebdo' && dow(date) !== p.weekday) continue;
    const push = (min: number, body: string, title: string, url: string, n = 0) => {
      if (!inSleep(date, min, c)) out.push({ id: `${p.id}:${date}:${n}`, category: p.id, date, min, title: nom || title, body, url });
    };
    const it = items.find((i) => i.key === p.id), closed = it && it.status !== 'active', at = p.time ? toMin(p.time) : null;
    if (p.id === 'eau') {
      const a = wake + 60, b = Math.max(a, bed - 60);
      for (let n = 0; n < p.per_day; n++) push(at !== null ? at + n * 180 : Math.round((a + ((b - a) * (n + 0.5)) / p.per_day) / 5) * 5, WATER[n % 3], 'Boire de l’eau', '#/', n);
    } else if (p.id === 'douaa') push(at ?? wake + 45, 'Ton douaa du jour est là, quand tu veux.', 'Douaa du jour', '#/rituels/douaa');
    else if (p.id === 'mot') { const hier = shiftInterval(c.shifts[addDays(date, -1)]); push(at ?? wake + 30, hier && hier.b >= 1440 + 180 ? 'Bravo pour ta nuit. Prends ton temps aujourd’hui.' : MOTS[Math.floor(Date.parse(date + 'T00:00:00Z') / 864e5) % MOTS.length], 'Un mot doux', '#/'); }
    else if (p.id === 'bilan') { const w = shiftInterval(sh); push(at ?? (w && w.a - 60 < 1140 && w.b + 30 > 1140 ? wake + 60 : 1140), 'Ta semaine en quelques lignes. Tu veux la voir ?', 'Mon bilan', '#/bilan'); }
    else if (!it || closed) continue;
    else if (p.id === 'tenue') {
      const nw = shiftInterval(c.shifts[addDays(date, 1)]);
      if (nw && (at ?? it.min) !== null) push(at ?? it.min!, `Demain, tu commences à ${hour(nw.a)}. On prépare ta tenue ?`, 'Tenue de demain', '#/rituels/elegance');
    } else if ((at ?? it.min) !== null) {
      if (p.id === 'soir') push(at ?? it.min!, 'Un peu de temps pour toi ce soir ?', it.title, '#/rituels/beaute/soir');
      if (p.id === 'sport') push(at ?? it.min! - 10, `Quelques minutes pour bouger ? ${it.title}, ${it.dur} min.`, 'Sport', '#/rituels/sport');
      if (p.id === 'plaisir') push(at ?? it.min!, 'Et si tu t’offrais un petit plaisir aujourd’hui ?', 'Petit plaisir', '#/rituels/bien-etre');
    }
  }
  return out.sort((a, b) => a.min - b.min);
}
/** Rappels arrivés à échéance dans les `window` dernières minutes. */
export function dueNow(now: { date: ISO; min: number }, forDate: (d: ISO) => Reminder[], window = 10): Reminder[] {
  return [...forDate(addDays(now.date, -1)).map((r) => ({ r, m: r.min - 1440 })), ...forDate(now.date).map((r) => ({ r, m: r.min }))]
    .filter(({ m }) => m <= now.min && m > now.min - window).map(({ r }) => r);
}
