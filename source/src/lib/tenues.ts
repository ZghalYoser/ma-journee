/** Compose des tenues avec les vêtements de la propriétaire : aucune image inventée, uniquement ses photos. */
export type Type = 'haut' | 'bas' | 'robe' | 'veste' | 'chaussures' | 'sac' | 'foulard';
export type Temps = 'froid' | 'doux' | 'chaud';
export interface Piece { id: string; photo: string; name: string; type: Type; color: string; warmth: Temps | 'tout'; created: string }
export const TYPES: [Type, string, string][] = [['haut', 'Haut', 'Hauts'], ['bas', 'Bas', 'Bas'], ['robe', 'Robe', 'Robes'], ['veste', 'Veste ou manteau', 'Vestes'], ['chaussures', 'Chaussures', 'Chaussures'], ['sac', 'Sac', 'Sacs'], ['foulard', 'Foulard', 'Foulards']];
/** Nom, teinte affichée, et famille : un neutre va avec tout. */
export const COULEURS: [string, string, boolean][] = [['Noir', '#2B2730', true], ['Blanc', '#FFFFFF', true], ['Crème', '#F6EBD8', true], ['Beige', '#D9BF9C', true], ['Marron', '#7A5237', true], ['Gris', '#A6A3AB', true], ['Marine', '#27335C', true], ['Jean', '#6F8FB8', true], ['Rose', '#F0A3BF', false], ['Bordeaux', '#7D1F3D', false], ['Rouge', '#D2333F', false], ['Orange', '#EC8A4B', false], ['Jaune', '#F2CF5B', false], ['Vert', '#5E9B72', false], ['Bleu', '#4E86D8', false], ['Violet', '#9A72C9', false], ['Motif', 'linear-gradient(135deg,#F0A3BF 25%,#F2CF5B 25% 50%,#5E9B72 50% 75%,#4E86D8 75%)', false]];
const NEUTRE = new Set(['', ...COULEURS.filter((c) => c[2]).map((c) => c[0])]), AMIES = new Set(['Bordeaux+Rose', 'Rose+Violet', 'Bleu+Violet', 'Bleu+Vert', 'Jaune+Orange', 'Orange+Rouge']);
/** Une couleur vive avec des neutres est le plus sûr ; deux proches vont bien ; trois, ou un motif avec une autre couleur, beaucoup moins. */
export function accord(p: Pick<Piece, 'color'>[]): number {
  const v = p.map((x) => x.color).filter((c) => !NEUTRE.has(c)), u = [...new Set(v)].sort();
  if (v.filter((c) => c === 'Motif').length > 1 || u.length > 2) return -6;
  return u.length === 0 ? 2 : u.length === 1 ? 3 : u.includes('Motif') ? -2 : AMIES.has(u.join('+')) ? 2 : -1;
}
export const idTenue = (p: Pick<Piece, 'id'>[]) => 'd:' + p.map((x) => x.id).join('+');
/** Retrouve les pièces d'une tenue choisie. null si l'une a été supprimée. */
export function lireTenue(id: string | undefined, all: Piece[]): Piece[] | null { if (!id?.startsWith('d:')) return null; const l = id.slice(2).split('+').map((x) => all.find((p) => p.id === x)); return l.length && l.every(Boolean) ? (l as Piece[]) : null; }
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
export const compatible = (p: Piece, t: Temps | null) => !t || p.warmth === 'tout' || p.warmth === t;
/** Ce qu'il manque pour composer, dit simplement. */
export function manque(all: Piece[], t: Temps | null): string | null { const l = all.filter((p) => compatible(p, t)), a = (x: Type) => l.some((p) => p.type === x); return a('robe') || (a('haut') && a('bas')) ? null : a('haut') ? 'Il manque un bas' : a('bas') ? 'Il manque un haut' : 'Il manque un haut et un bas, ou une robe'; }
/** `portees` : identifiants des tenues récentes, la plus récente d'abord. Le résultat est stable pour une même date. */
export function composer(all: Piece[], t: Temps | null, date: string, portees: string[] = [], max = 12): Piece[][] {
  const l = all.filter((p) => compatible(p, t)), de = (x: Type) => l.filter((p) => p.type === x), recent = new Map<string, number>(); portees.slice(0, 7).forEach((id, i) => { for (const x of id.replace(/^d:/, '').split('+')) if (!recent.has(x)) recent.set(x, 7 - i); });
  const bases = [...de('robe').map((r) => [r]), ...de('haut').flatMap((h) => de('bas').map((b) => [h, b]))], vus = new Map<string, number>();
  const cout = (p: Piece) => (recent.get(p.id) ?? 0) * 0.45 + (vus.get(p.id) ?? 0) * 1.6 - hash(date + p.id) * 0.8, note = (o: Piece[]) => accord(o) - o.reduce((n, p) => n + cout(p), 0) + hash(date + idTenue(o)) * 0.5;
  const out: Piece[][] = []; let reste = bases;
  while (reste.length && out.length < max) {
    const base = reste.reduce((a, b) => (note(b) > note(a) ? b : a)); reste = reste.filter((x) => x !== base); let o = base;
    for (const x of (t === 'chaud' ? ['chaussures', 'sac', 'foulard'] : ['veste', 'chaussures', 'sac', 'foulard']) as Type[]) { const c = de(x); if (c.length) o = [...o, c.reduce((a, b) => (note([...o, b]) > note([...o, a]) ? b : a))]; }
    for (const p of o) vus.set(p.id, (vus.get(p.id) ?? 0) + 1); out.push(o);
  }
  return out;
}
/** Remplace une pièce par la suivante du même type. */
export function changer(o: Piece[], p: Piece, all: Piece[], t: Temps | null): Piece[] { const c = all.filter((x) => x.type === p.type && (compatible(x, t) || x.id === p.id)), n = c[(c.findIndex((x) => x.id === p.id) + 1) % c.length]; return o.map((x) => (x.id === p.id ? n : x)); }
