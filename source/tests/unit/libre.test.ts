import { expect, test } from 'vitest';
import { INGREDIENTS } from '../../src/data/kitchen.ts';
import { needs, missing } from '../../src/lib/kitchen.ts';
import { lireLigne, lireTexte, versIngredients } from '../../src/lib/libre.ts';
const L = (s: string) => { const x = lireLigne(s, INGREDIENTS)!; return [x.id, x.qty, x.unit]; };
const id = (n: string) => INGREDIENTS.find((i) => i.name === n)!.id;
test('comprend l’écriture libre', () => {
  expect(L('3 tomates')).toEqual([id('Tomate'), 3, '']); expect(L('- 200g de riz')).toEqual([id('Riz'), 200, 'g']); expect(L('2 c. à s. d’huile d’olive')).toEqual([id('Huile d’olive'), 2, 'c. à s.']); expect(L('2 cuillères à soupe de miel')).toEqual([id('Miel'), 2, 'c. à s.']);
  expect(L('6 œufs')).toEqual([id('Œuf'), 6, '']); expect(L('1,5 l de lait')).toEqual([id('Lait'), 1.5, 'l']); expect(L('½ citron')).toEqual([id('Citron'), 0.5, '']); expect(L('1/2 oignon haché')).toEqual([id('Oignon'), 0.5, '']); expect(L('2 gousses d\'ail')).toEqual([id('Ail'), 2, 'gousse']); expect(L('Sel')).toEqual([id('Sel'), null, '']);
});
test('ne confond pas les produits voisins', () => {
  expect(L('4 pommes de terre')[0]).toBe(id('Pomme de terre')); expect(L('lait de coco')[0]).toBe('libre:lait-de-coco'); expect(L('200 g de farine')).toEqual(['libre:farine', 200, 'g']); expect(L('sauce tomate')[0]).toBe('libre:sauce-tomate'); expect(L('1 laitue')).toEqual(['libre:laitue', 1, '']); expect(L('lait d’amande')[0]).not.toBe(id('Lait'));
});
test('une seule ligne : les virgules séparent ; plusieurs : non', () => { expect(lireTexte('tomates, 1,5 kg de farine, sel', INGREDIENTS).length).toBe(3); expect(lireTexte('1 oignon, haché\n\n2 œufs', INGREDIENTS).length).toBe(2); expect(lireTexte('Pour la sauce :\nmiel', INGREDIENTS)[0].id).toBeUndefined(); expect(lireTexte('', INGREDIENTS)).toEqual([]); });
test('les produits inconnus vont aussi dans les courses, avec ou sans quantité', () => {
  const r = { id: 'x', title: 'Gâteau', kind: 'plat', minutes: 30, servings: 2, photo: '', steps: [], libre: true, ingredients: versIngredients(lireTexte('200 g de farine\nlevure\n3 œufs\nvanille (facultatif)', INGREDIENTS)) } as never;
  const n = needs([{ id: 'm', recipe_id: 'x', date_from: '2026-12-29', date_to: '2026-12-29', meals: 2, persons: 2, batches: 1 }], [r]); expect(n.map((x) => x.id)).toEqual(['libre:farine', 'libre:levure', id('Œuf')]); expect(n[0].amounts[0].qty).toBe(400); expect(n[1].amounts).toEqual([]); expect(missing(r, new Set([id('Œuf')]))).toEqual(['libre:farine', 'libre:levure']);
});
