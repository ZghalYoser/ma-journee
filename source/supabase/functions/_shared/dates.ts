/** Dates « murales » : tout est exprimé en date locale + minutes, le fuseau n'intervient qu'aux frontières. */
export type ISO = string;
const D = 86400000;
const utc = (iso: ISO) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const addDays = (iso: ISO, n: number): ISO => new Date(utc(iso) + n * D).toISOString().slice(0, 10);
export const diffDays = (a: ISO, b: ISO) => Math.round((utc(a) - utc(b)) / D);
/** 0 = lundi … 6 = dimanche */
export const dow = (iso: ISO) => (new Date(utc(iso)).getUTCDay() + 6) % 7;
export const mondayOf = (iso: ISO) => addDays(iso, -dow(iso));
export const weekOf = (iso: ISO) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(iso), i));
export const toMin = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
export const toHM = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
export const fmtH = (m: number) => {
  const [h, mn] = toHM(m).split(':');
  return `${+h} h${mn === '00' ? '' : ` ${mn}`}`;
};
/** Date et minute locales à un instant donné. Intl gère l'heure d'été. */
export function localNow(tz = 'Europe/Paris', at = new Date()): { date: ISO; min: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(at).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
export const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const longDate = (iso: ISO) => `${DAYS[dow(iso)]} ${+iso.slice(8)}${+iso.slice(8) === 1 ? 'er' : ''} ${MONTHS[+iso.slice(5, 7) - 1]}`;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
