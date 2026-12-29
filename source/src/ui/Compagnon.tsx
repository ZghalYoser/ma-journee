import { useState, type ReactNode } from 'react';
import { addDays } from '@shared/dates.ts';
import { inSleep, shiftInterval, type DayItem, type Shift } from '@shared/planning.ts';
import { AFFIRMATIONS, daily } from '../data/wellbeing.ts';
import { motDuMoment, OU, PRESENTATIONS, salut, type Etat, type Humeur } from '../lib/compagnon.ts';
import { ctxOf, dayItems, setItem, setSettings, today, useNow, useRecipes, useHave, useSettings } from '../lib/domain.ts';
import { pret } from '../lib/kitchen.ts';
import { left, type Liste } from '../screens/listes.tsx';
import { manque, type Piece } from '../lib/tenues.ts';
import { go } from '../lib/router.ts';
import { getState, toast, useStore } from '../lib/store.ts';
import { Btn, cx, Sheet } from './kit.tsx';
import { Icon } from './icons.tsx';
const ROUTE: Record<string, string> = { douaa: '/rituels/douaa', sport: '/rituels/sport', tenue: '/rituels/elegance', soir: '/rituels/beaute/soir', shower: '/rituels/beaute/shower', batch: '/cuisine/preparations', plaisir: '/rituels/bien-etre', repas: '/cuisine' };
export const routeDe = (i: DayItem) => (i.ref === 'visage' ? '/rituels/sport/visage' : ROUTE[i.kind] ?? null);
/** Dessin original : un petit bouton de fleur, avec deux feuilles pour bras. */
export function Bouton({ h = 'content', size = 84 }: { h?: Humeur; size?: number }) {
  return <svg className={cx('bouton', h)} width={size} height={size * 1.1} viewBox="0 0 100 110" aria-hidden="true"><defs><linearGradient id="pb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F58FB6" /><stop offset="1" stopColor="#FBC7DA" /></linearGradient></defs>
    <ellipse cx="50" cy="105" rx="24" ry="4" fill="#45223f18" /><g className="corps"><g className="bg"><path d="M26 74C10 74 4 63 6 52c12 0 20 8 22 18Z" fill="#8CC79C" /><path d="M9 55c7 4 12 9 17 16" stroke="#5E9B72" strokeWidth="1.600" fill="none" strokeLinecap="round" /></g><g className="bd"><path d="M74 74c16 0 22-11 20-22-12 0-20 8-22 18Z" fill="#8CC79C" /><path d="M91 55c-7 4-12 9-17 16" stroke="#5E9B72" strokeWidth="1.600" fill="none" strokeLinecap="round" /></g>
      <path d="M50 9c7 5 11 11 12 17 5-4 10-6 15-6 5 13 7 26 7 40 0 25-15 42-34 42S16 85 16 60c0-14 2-27 7-40 5 0 10 2 15 6 1-6 5-12 12-17Z" fill="url(#pb)" /><path d="M38 26c-3 6-4 11-4 16M62 26c3 6 4 11 4 16" stroke="#E46E9D" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".55" />
      <circle cx="30" cy="70" r="5.500" fill="#F27BA8" opacity=".55" /><circle cx="70" cy="70" r="5.500" fill="#F27BA8" opacity=".55" />
      {h === 'content' ? <g className="yeux" fill="#45223F"><ellipse cx="38" cy="60" rx="4.200" ry="5.400" /><ellipse cx="62" cy="60" rx="4.200" ry="5.400" /><circle cx="39.600" cy="58" r="1.500" fill="#fff" /><circle cx="63.600" cy="58" r="1.500" fill="#fff" /></g> : <g stroke="#45223F" strokeWidth="2.800" fill="none" strokeLinecap="round">{h === 'joie' ? <path d="M33 62q5-7 10 0M57 62q5-7 10 0" /> : <path d="M33 60q5 5 10 0M57 60q5 5 10 0" />}</g>}
      <path d={h === 'joie' ? 'M43 71q7 9 14 0Z' : h === 'dort' ? 'M47 74q3 2 6 0' : 'M44 72q6 6 12 0'} stroke="#45223F" strokeWidth="2.600" fill={h === 'joie' ? '#C2245F' : 'none'} strokeLinecap="round" strokeLinejoin="round" /></g>{h === 'dort' && <g className="zz" fill="#7A2F96" fontFamily="inherit" fontWeight="600"><text x="78" y="26" fontSize="15">z</text><text x="88" y="14" fontSize="11">z</text></g>}</svg>;
}
export const nomDe = (c: { nom?: string }) => c.nom || 'Petit Bout';
function useEtat(): Etat {
  const s = useStore(), n = useNow(), sh = (d: string) => (s.rows.shifts as unknown as Shift[]).find((x) => x.date === d), { ctx } = ctxOf(s), hier = shiftInterval(sh(addDays(n.date, -1))), cur = sh(n.date), i = shiftInterval(cur), it = dayItems(n.date, s).filter((x) => x.status !== 'skipped'), act = it.filter((x) => x.status === 'active' && x.kind !== 'douaa'), dem = sh(addDays(n.date, 1));
  const p = act.filter((x) => x.min !== null && x.min + x.dur > n.min).sort((a, b) => a.min! - b.min!)[0] ?? act.find((x) => x.min === null) ?? null, nuit = hier && hier.b > 1440 ? hier.b - 1440 : 0;
  return { ...n, dort: inSleep(n.date, n.min, ctx) || inSleep(addDays(n.date, -1), n.min + 1440, ctx), travail: nuit && n.min < nuit ? { a: 0, b: nuit } : i, repos: cur?.kind === 'repos', sortDeNuit: nuit >= 180 && n.min >= nuit && n.min < 840, horaire: !!cur, prochain: p && { t: p.title, min: p.min, r: routeDe(p) }, faits: it.filter((x) => x.status === 'done').length, demainTravail: !!shiftInterval(dem), tenuePrete: !manque(s.rows.clothes as unknown as Piece[], null), tenueChoisie: s.rows.outfit_choices.some((c) => c.id === addDays(n.date, 1)), todo: s.rows.lists.reduce((a, l) => a + left(l as unknown as Liste, n.date), 0) };
}
const vu = (id: string) => { const c = (getState().rows.settings[0]?.compagnon ?? {}) as { vus?: string[] }; setSettings({ compagnon: { ...c, vus: [...(c.vus ?? []), id] } }); };
const Bulle = ({ h, children, onTap, nom }: { h: Humeur; children: ReactNode; onTap: () => void; nom: string }) => <section className="compagnon" aria-label={nom}><button type="button" className="perso" aria-label={`Parler à ${nom}`} onClick={onTap}><Bouton h={h} /></button><div className="bulle">{children}</div></section>;
/** Sur l'accueil : il dit ce qui compte maintenant, une seule chose à la fois. */
export function Compagnon() {
  const s = useSettings(), c = s.compagnon, e = useEtat(), m = motDuMoment(e), [o, setO] = useState(false), nom = nomDe(c); if (c.cache) return null;
  return <><Bulle nom={nom} h={c.vus?.includes('accueil') ? m.h : 'joie'} onTap={() => setO(true)}>{c.vus?.includes('accueil') ? <><p><b>{salut(e.min, s.display_name)}</b> {m.t}</p><div className="act">{m.a && <button type="button" className="mini plein" onClick={() => go(m.a!.r)}>{m.a.l}</button>}<button type="button" className="mini" onClick={() => setO(true)}>Aide-moi</button></div></> : <><p><b>{salut(e.min, s.display_name)}</b> Moi, c’est {nom}. Je t’accompagne ici. Si tu te sens perdue, touche-moi.</p><div className="act"><button type="button" className="mini plein" onClick={() => vu('accueil')}>Enchantée</button></div></>}</Bulle>{o && <Guide onClose={() => setO(false)} />}</>;
}
/** Dans les autres onglets : présent en haut à gauche, il explique la page la première fois. */
export function CompagnonBtn() { const c = useSettings().compagnon, [o, setO] = useState(false); return c.cache ? null : <><button type="button" className="ib perso" aria-label={`Parler à ${nomDe(c)}`} onClick={() => setO(true)}><Bouton size={38} /></button>{o && <Guide onClose={() => setO(false)} />}</>; }
export function Presentation({ id }: { id: string }) { const c = useSettings().compagnon, [o, setO] = useState(false); return c.cache || c.vus?.includes(id) ? null : <><Bulle nom={nomDe(c)} h="joie" onTap={() => setO(true)}><p>{PRESENTATIONS[id]}</p><div className="act"><button type="button" className="mini plein" onClick={() => vu(id)}>D’accord</button></div></Bulle>{o && <Guide onClose={() => setO(false)} />}</>; }
type Rep = { t: string; h: Humeur; a?: [string, () => void][]; ou?: boolean };
function Guide({ onClose }: { onClose: () => void }) {
  const s = useStore(), st = useSettings(), e = useEtat(), rec = useRecipes(), have = useHave(), [r, setR] = useState<Rep | null>(null), [k, setK] = useState(0), d = today(), va = (p: string) => () => { onClose(); go(p); };
  const leger = dayItems(d, s).filter((i) => i.status === 'active' && ['sport', 'batch', 'plaisir', 'shower'].includes(i.kind));
  const manger = (): Rep => { const m = s.rows.menu.find((x) => x.date_from <= d && x.date_to >= d), a = m && rec.find((x) => x.id === m.recipe_id), l = rec.filter((x) => x.kind === 'plat' && pret(x, have)); if (a) return { t: `Dans ton menu, il y a : ${a.title}.`, h: 'joie', a: [['Voir la recette', va(`/cuisine/recette/${a.id}`)]] }; const p = l.length ? daily(l, d, k) : null; return p ? { t: `Avec ce que tu as coché en stock : ${p.title}, ${p.minutes} minutes.`, h: 'joie', a: [['Voir la recette', va(`/cuisine/recette/${p.id}`)], ['Mes autres idées', va('/cuisine')]] } : { t: 'Je ne vois pas de plat complet avec ton stock. On regarde tes inspirations ?', h: 'content', a: [['Mes inspirations', va('/cuisine')], ['Revoir mon stock', va('/cuisine/stock')]] }; };
  const Q: [string, string, () => Rep][] = [
    ['horloge', 'Qu’est-ce que je fais maintenant ?', () => { const m = motDuMoment(e); return { t: m.t, h: m.h, a: m.a ? [[m.a.l, va(m.a.r)]] : [] }; }],
    ['lune', 'Je suis fatiguée', () => ({ t: leger.length ? `Alors on allège. Je peux passer ${leger.map((i) => i.title.toLowerCase()).join(', ')}. Rien n’est perdu.` : 'Alors on ne fait rien de plus. Ta journée est déjà légère, repose-toi.', h: 'dort', a: leger.length ? [['Alléger ma journée', () => { for (const i of leger) setItem(d, i, { status: 'skipped' }); toast('Ta journée est plus légère.', () => { for (const i of leger) setItem(d, i, { status: 'active' }); }); onClose(); go('/'); }]] : [['Un moment doux', va('/rituels/bien-etre')]] })],
    ['play', 'J’ai cinq minutes', () => ({ t: 'Cinq minutes, c’est parfait. Tu préfères bouger ou te poser ?', h: 'joie', a: [['Bouger doucement', va('/seance?z=corps|5|douce|0')], ['Me poser', va('/rituels/bien-etre')], ['Lire le douaa du jour', va('/rituels/douaa')]] })],
    ['repas', 'Qu’est-ce qu’on mange ?', manger],
    ['tenue', 'Qu’est-ce que je mets demain ?', () => (e.tenueChoisie ? { t: 'Ta tenue de demain est déjà choisie.', h: 'joie', a: [['La revoir', va('/rituels/elegance')]] } : e.tenuePrete ? { t: 'J’ai des idées avec tes vêtements.', h: 'joie', a: [['Voir ma tenue', va('/rituels/elegance')]] } : { t: `${manque(s.rows.clothes as unknown as Piece[], null)} dans ton dressing. Ajoute-le, et je compose avec.`, h: 'content', a: [['Ajouter mes vêtements', va('/rituels/dressing')]] })],
    ['coeur', 'Dis-moi un mot doux', () => { setK(k + 1); return { t: daily(AFFIRMATIONS, d, k), h: 'joie', a: [] }; }],
    ['loupe', 'Je cherche quelque chose', () => ({ t: 'Dis-moi quoi, je t’y emmène.', h: 'content', ou: true })]];
  return <Sheet title={nomDe(st.compagnon)} onClose={onClose}><div className="compagnon"><span className="perso"><Bouton h={r?.h ?? 'content'} /></span><div className="bulle" role="status"><p>{r?.t ?? `${salut(e.min, st.display_name)} Qu’est-ce qui t’aiderait ?`}</p></div></div>
    {r?.a?.map(([l, f], i) => <Btn key={l} kind={i ? 'contour' : 'plein'} onClick={f}>{l}</Btn>)}{r?.ou && <div>{OU.map(([i, l, p]) => <button key={p} type="button" className="ligne" onClick={va(p)}><Icon n={i} size={22} /><span>{l}</span><Icon n="chevron" size={20} /></button>)}</div>}
    {r ? <Btn kind="lien" onClick={() => setR(null)}>Autre question</Btn> : <div>{Q.map(([i, l, f]) => <button key={l} type="button" className="ligne" onClick={() => setR(f())}><Icon n={i} size={22} /><span>{l}</span></button>)}</div>}</Sheet>;
}
