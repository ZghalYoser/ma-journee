import { INGREDIENTS, type Aisle, type Ingredient, type Prep, type Recipe, type RecipeIng, type Unit } from '../data/kitchen.ts';
export interface MenuRow { id: string; recipe_id: string; date_from: string; date_to: string; meals: number; persons: number; batches: number }
export interface StockRow { id: string; name: string; place: Ingredient['place']; available: boolean; custom: boolean }
export const norm = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').trim();
export function catalog(stock: StockRow[]): Ingredient[] {
  const known = new Set(INGREDIENTS.map((i) => i.id));
  return [...INGREDIENTS.map((i) => { const s = stock.find((x) => x.id === i.id); return s ? { ...i, place: s.place } : i; }), ...stock.filter((s) => !known.has(s.id)).map((s) => ({ id: s.id, name: s.name, place: s.place, aisle: 'epicerie' as Aisle }))];
}
/** Ingrédients obligatoires absents du stock. On ne connaît pas les quantités : on ne promet jamais qu'elles suffisent. */
export const missing = (r: Recipe, have: Set<string>) => r.ingredients.filter((i) => !i.optional && !have.has(i.id)).map((i) => i.id);
/** Recette dont tous les ingrédients notés sont en stock. Sans ingrédient noté, on n'affirme rien. */
export const pret = (r: Recipe, have: Set<string>) => r.ingredients.length > 0 && !missing(r, have).length;
export const totalPortions = (m: Pick<MenuRow, 'meals' | 'persons'>) => m.meals * m.persons;
export const perBatch = (m: Pick<MenuRow, 'meals' | 'persons' | 'batches'>) => totalPortions(m) / m.batches;
const CONV: Record<string, [string, number]> = { kg: ['g', 1000], g: ['g', 1], l: ['ml', 1000], cl: ['ml', 10], ml: ['ml', 1], 'c. à s.': ['ml', 15], 'c. à c.': ['ml', 5] };
const nf = (n: number) => { const r = Math.round(n * 100) / 100, f = Math.floor(r), d = r - f; const s = Math.abs(d - 0.5) < 0.01 ? '½' : Math.abs(d - 0.25) < 0.01 ? '¼' : Math.abs(d - 0.75) < 0.01 ? '¾' : null; return s ? `${f || ''}${s}` : String(Math.round(r * 10) / 10).replace('.', ','); };
const PL: Record<string, string> = { gousse: 'gousses', botte: 'bottes', 'boîte': 'boîtes', 'pincée': 'pincées', 'poignée': 'poignées', verre: 'verres', tasse: 'tasses', sachet: 'sachets', tranche: 'tranches', paquet: 'paquets' };
export const fmtQty = (qty: number | null, unit: Unit | string) => qty === null ? (unit ? `1 ${unit}` : '') : `${nf(qty)}${unit ? ` ${qty > 1 ? PL[unit] ?? unit : unit}` : ''}`;
export interface Need { id: string; amounts: { qty: number; unit: string }[]; from: string[] }
export function needs(menu: MenuRow[], recipes: Recipe[]): Need[] {
  const m = new Map<string, Need>();
  for (const e of menu) {
    const r = recipes.find((x) => x.id === e.recipe_id); if (!r) continue;
    const k = totalPortions(e) / r.servings;
    for (const i of r.ingredients) {
      if (i.optional || (i.qty === null && !r.libre)) continue;
      const [u, f] = CONV[i.unit] ?? [i.unit, 1], n = m.get(i.id) ?? { id: i.id, amounts: [], from: [] }, a = n.amounts.find((x) => x.unit === u);
      if (i.qty === null) { /* sans quantité : le nom suffit */ } else if (a) a.qty += i.qty * k * f; else n.amounts.push({ qty: i.qty * k * f, unit: u });
      if (!n.from.includes(r.title)) n.from.push(r.title); m.set(i.id, n);
    }
  }
  return [...m.values()];
}
export const fmtNeed = (n: Need) => n.amounts.map(({ qty, unit }) =>
  unit === 'g' && qty >= 1000 ? fmtQty(qty / 1000, 'kg') : unit === 'ml' && qty >= 1000 ? fmtQty(qty / 1000, 'l') : unit === 'ml' && qty < 100 ? fmtQty(Math.round(qty / 15 * 2) / 2 || 0.5, 'c. à s.') : unit === 'ml' ? fmtQty(qty / 10, 'cl')
    : ['g'].includes(unit) ? fmtQty(Math.ceil(qty / 10) * 10, 'g') : fmtQty(Math.ceil(qty), unit)).join(' + ');
export const scaled = (i: RecipeIng, factor: number) => fmtQty(i.qty === null ? null : i.qty * factor, i.unit);

export interface PrepTask { id: string; icon: string; label: string; detail: { title: string; qty: string }[] }
const VERB: Record<Prep['action'], string> = { laver: 'Laver', hacher: 'Hacher', couper: 'Couper', cuire: 'Cuire à l’eau' };
/** Regroupe les gestes communs (même action, même ingrédient) en gardant la quantité de chaque recette. */
export function prepTasks(menu: MenuRow[], recipes: Recipe[], ings: Ingredient[]): PrepTask[] {
  const out = new Map<string, PrepTask>(), order: Prep['action'][] = ['laver', 'hacher', 'couper', 'cuire'];
  const add = (id: string, icon: string, label: string, title: string, qty: string) => { const t = out.get(id) ?? { id, icon, label, detail: [] }; const d = t.detail.find((x) => x.title === title); if (!d) t.detail.push({ title, qty }); out.set(id, t); };
  const list = menu.flatMap((e) => { const r = recipes.find((x) => x.id === e.recipe_id); return r ? [{ e, r }] : []; });
  const tot = new Map<string, { r: Recipe; portions: number; cooks: string[] }>();
  for (const { e, r } of list) { const t = tot.get(r.id) ?? { r, portions: 0, cooks: [] }; t.portions += totalPortions(e); t.cooks.push(e.batches > 1 ? `${e.batches} fois pour ${nf(perBatch(e))}` : `une fois pour ${nf(perBatch(e))}`); tot.set(r.id, t); }
  for (const a of order) for (const { r, portions } of tot.values()) for (const p of r.prep ?? []) if (p.action === a) {
    const ing = ings.find((i) => i.id === p.id), ri = r.ingredients.find((i) => i.id === p.id); if (!ing || !ri) continue;
    add(`${a}:${p.id}`, a, `${VERB[a]} : ${(ing.plural ?? ing.name).toLowerCase()}`, r.title, scaled(ri, portions / r.servings));
  }
  for (const { r, cooks } of tot.values()) add(`cuisiner:${r.id}`, 'cuire', `Cuisiner : ${r.title}`, cooks.join(' + '), '');
  if (tot.size) for (const { r, portions } of tot.values()) add('repartir', 'boite', 'Répartir les portions', r.title, `${nf(portions)} portions`);
  return [...out.values()];
}
