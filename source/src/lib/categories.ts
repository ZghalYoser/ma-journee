import { norm } from './kitchen.ts';
/** Catégories de cuisine et mots qui les désignent, au singulier et sans accents. Ils servent au classement et à la recherche (« pasta » trouve les pâtes). */
export const CATS: [string, string][] = [
  ['Pâtes', 'pate pasta spaghetti penne lasagne macaroni tagliatelle nouille rigatoni gnocchi ravioli farfalle linguine makrouna'], ['Couscous', 'couscous kousksi'], ['Tajines', 'tajine tagine'], ['Riz', 'riz risotto rice paella biryani'],
  ['Salades', 'salade salad mechouia bowl crudite'], ['Soupes', 'soupe chorba veloute potage harira lablabi bouillon'], ['Œufs', 'oeuf ojja omelette chakchouka shakshuka frittata'], ['Poulet et viande', 'poulet chicken viande boeuf agneau dinde kefta steak kamounia escalope'], ['Poisson', 'poisson thon saumon crevette dorade fish calamar'],
  ['Pizzas et sandwichs', 'pizza sandwich burger wrap panini tacos fricasse toast tartine'], ['Apéro', 'apero aperitif planche brick tapas mezze buffet amuse'], ['Petit déjeuner', 'dejeuner brunch pancake granola porridge crepe gaufre'], ['Desserts', 'dessert gateau cake tarte cookie brownie glace mousse chocolat biscuit cheesecake tiramisu patisserie makroud baklawa'], ['Smoothies', 'smoothie jus juice milkshake boisson the cafe limonade citronnade'],
];
const mots = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w));
export interface Classable { title: string; category?: string; kind?: string }
/** La catégorie choisie l'emporte ; sinon on la déduit du nom. */
export function categoriesDe(x: Classable): string[] {
  if (x.category) return [x.category]; const m = mots(x.title), l = CATS.filter(([c, k]) => c !== 'Smoothies' && mots(k).some((w) => m.includes(w))).map(([c]) => c);
  return x.kind === 'boisson' ? ['Smoothies'] : l.length || !m.some((w) => ['smoothie', 'jus', 'milkshake', 'limonade', 'citronnade'].includes(w)) ? l : ['Smoothies'];
}
/** Chaque mot cherché doit commencer un mot du nom, de la note, des ingrédients ou de la catégorie. */
export function correspond(q: string, x: Classable, autres = ''): boolean {
  const c = categoriesDe(x), m = [...mots(`${x.title} ${autres} ${c.join(' ')}`), ...CATS.filter(([n]) => c.includes(n)).flatMap(([, k]) => mots(k))];
  return mots(q).filter((w) => !['recette', 'de', 'du', 'des', 'aux', 'au', 'la', 'le', 'les', 'et', 'a', 'd', 'l'].includes(w)).every((w) => m.some((y) => y.startsWith(w)));
}
