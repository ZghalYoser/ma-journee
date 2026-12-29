import type { Ingredient, RecipeIng, Unit } from '../data/kitchen.ts';
import { norm } from './kitchen.ts';
/** Une ligne écrite librement. `id` relie au stock et aux courses ; absent pour un titre comme « Pour la sauce : ». */
export interface Ligne { t: string; id?: string; name?: string; qty: number | null; unit: string; optional?: boolean }
const U: [RegExp, string][] = [[/^(kilos?|kg)\b/, 'kg'], [/^(grammes?|gr|g)\b/, 'g'], [/^(millilitres?|ml)\b/, 'ml'], [/^(centilitres?|cl)\b/, 'cl'], [/^(litres?|l)\b(?! )?/, 'l'],
  [/^(c\.? ?a\.? ?s(oupe)?\b\.?|cas\b|cs\b|cuilleres? a soupe)/, 'c. à s.'], [/^(c\.? ?a\.? ?c(afe)?\b\.?|cac\b|cc\b|cuilleres? a cafe)/, 'c. à c.'],
  [/^gousses?\b/, 'gousse'], [/^bottes?\b/, 'botte'], [/^boites?\b/, 'boîte'], [/^pincees?\b/, 'pincée'], [/^poignees?\b/, 'poignée'], [/^verres?\b/, 'verre'], [/^tasses?\b/, 'tasse'], [/^sachets?\b/, 'sachet'], [/^tranches?\b/, 'tranche'], [/^paquets?\b/, 'paquet']];
const F: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, un: 1, une: 1, deux: 2, trois: 3, quatre: 4 };
/** Même texte sans accents, caractère pour caractère, pour pouvoir découper l'original. */
const plat = (s: string) => [...s].map((c) => c.normalize('NFD')[0].toLowerCase()).join('');
const sing = (s: string) => norm(s).split(/[\s-]+/).map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).join(' ');
function nombre(s: string): [number | null, string] {
  const m = plat(s).match(/^(\d+) ?([½¼¾])|^(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)(?:\s*(?:-|a|ou)\s*(\d+(?:[.,]\d+)?))?|^([½¼¾])|^(une?|deux|trois|quatre)(?=\s)/); if (!m) return [null, s];
  const f = (x: string) => +x.replace(',', '.'), n = m[1] ? +m[1] + F[m[2]] : m[3] ? (+m[4] ? +m[3] / +m[4] : 0) : m[5] ? f(m[6] ?? m[5]) : F[m[7] ?? m[8]];
  return [n > 0 && n < 100000 ? n : null, s.slice(m[0].length).trim()];
}
export function lireLigne(brut: string, cat: Ingredient[]): Ligne | null {
  const t = brut.replace(/^[\s\-–—•*·✔️▪☐]+/u, '').trim(); if (!t) return null; if (/:$/.test(t)) return { t, qty: null, unit: '' };
  let s = t.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').normalize('NFC'); const optional = /facultatif|optionnel/i.test(s) || undefined; s = s.replace(/\([^)]*\)/g, ' ').replace(/[·,;.]?\s*(facultatif|optionnel)s?/gi, '').split(/,(?!\d)|;/)[0].replace(/\s+/g, ' ').trim();
  let [qty, r] = nombre(s), unit = ''; for (const [re, u] of qty === null ? [] : U) { const m = plat(r).match(re); if (m) { unit = u; r = r.slice(m[0].length).trim(); break; } }
  r = r.replace(/^(de la |de l[’']|du |des |de |d[’']|la |le |les |l[’'])/i, '').replace(/[\s.:!]+$/, '').trim(); if (!r || r.length > 60 || !/\p{L}/u.test(r)) return { t, qty: null, unit: '' };
  const k = sing(r), c = cat.filter((i) => [i.name, i.plural].some((n) => { if (!n) return false; const x = sing(n); if (k === x) return true; return k.startsWith(x + ' ') && !/^(de|d|du|des|au|aux|a|en|et|ou) /.test(k.slice(x.length + 1) + ' ') && !/^(coco|soja|amande|avoine)/.test(k.slice(x.length + 1)); })).sort((a, b) => b.name.length - a.name.length)[0];
  return { t, id: c?.id ?? `libre:${k.replace(/ /g, '-')}`, name: c?.name ?? r[0].toUpperCase() + r.slice(1), qty, unit, optional };
}
/** Un ingrédient par ligne. S'il n'y a qu'une ligne, les virgules séparent. */
export function lireTexte(texte: string | null | undefined, cat: Ingredient[]): Ligne[] {
  const l = (texte ?? '').split(/\r?\n/).filter((x) => x.trim()), p = l.length === 1 ? l[0].split(/,(?!\d)|;/) : l; return p.map((x) => lireLigne(x, cat)).filter((x): x is Ligne => !!x);
}
export function versIngredients(l: Ligne[]): RecipeIng[] { const o: RecipeIng[] = []; for (const x of l) if (x.id) { const d = o.find((y) => y.id === x.id); if (!d) o.push({ id: x.id, qty: x.qty, unit: x.unit as Unit, optional: x.optional }); else if (d.unit === x.unit && d.qty !== null && x.qty !== null) d.qty += x.qty; } return o; }
