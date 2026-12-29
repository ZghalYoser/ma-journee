import { useEffect, useState } from 'react';
import { go, useRoute } from '../lib/router.ts';
import { Sheet } from './kit.tsx';
import { Icon } from './icons.tsx';
const T = [['jour', '/', 'Aujourd’hui', 'maison'], ['moi', '/rituels', 'Moi', 'lotus'], ['cuisine', '/cuisine', 'Cuisine', 'toque'], ['dressing', '/rituels/elegance', 'Dressing', 'tenue']] as const;
const ongletDe = ([a, b]: string[]) => (a === 'cuisine' ? 'cuisine' : a === 'rituels' ? (b === 'dressing' || b === 'elegance' ? 'dressing' : 'moi') : a === 'profil' ? null : 'jour');
const A: [string, string, string, string][] = [['jour', 'liste', 'Une chose à faire', '/?ajouter=todo'], ['jour', 'calendrier', 'Un rendez-vous', '/?ajouter=rdv'], ['jour', 'horloge', 'Un geste avec une heure', '/?ajouter=geste'], ['cuisine', 'image', 'Une idée de cuisine', '/cuisine?ajouter=idee'], ['cuisine', 'chariot', 'Un article de courses', '/cuisine/courses?ajouter=article'], ['cuisine', 'frigo', 'Un produit en stock', '/cuisine/stock?ajouter=produit'], ['dressing', 'tenue', 'Un vêtement', '/rituels/dressing']];
/** Quatre onglets, et un seul bouton pour ajouter, toujours au même endroit. Il propose d'abord ce qui concerne la page ouverte. */
export function Tabs() {
  const { parts, path } = useRoute(), cur = ongletDe(parts), [o, setO] = useState(false), base = path.split('?')[0], l = [...A].sort((x, y) => rang(y) - rang(x)); function rang(x: (typeof A)[number]) { return x[3].split('?')[0] === base ? 2 : x[0] === cur ? 1 : 0; }
  const B = ([k, p, n, i]: (typeof T)[number]) => <button key={k} type="button" aria-current={cur === k ? 'page' : undefined} onClick={() => (path === p ? scrollTo({ top: 0 }) : go(p))}><Icon n={i} size={25} /><span>{n}</span></button>;
  return <><nav className="tabs" aria-label="Navigation principale">{T.slice(0, 2).map(B)}<button type="button" className="plus" aria-label="Ajouter" onClick={() => setO(true)}><i><Icon n="plus" size={28} /></i></button>{T.slice(2).map(B)}</nav>{o && <Sheet title="Ajouter" onClose={() => setO(false)}><div>{l.map(([, i, n, p]) => <button key={n} type="button" className="ligne" onClick={() => { setO(false); go(p, p.split('?')[0] === base); }}><Icon n={i} size={24} /><span>{n}</span><Icon n="chevron" size={20} /></button>)}</div></Sheet>}</>;
}
/** Ouvre la bonne feuille quand on arrive par le bouton +, puis nettoie l'adresse. */
export function useAjout(f: (quoi: string) => void) { const { q, path } = useRoute(), a = q.get('ajouter'); useEffect(() => { if (a) { go(path.split('?')[0], true); f(a); } }, [a]); }
export const Onglets = ({ on, l, className }: { on: string; l: readonly (readonly [string, string])[]; className?: string }) => <nav className={`onglets ${className ?? ''}`} aria-label="Dans cette page">{l.map(([p, n]) => <button key={p} type="button" aria-current={on === p ? 'page' : undefined} onClick={() => on !== p && go(p)}>{n}</button>)}</nav>;
