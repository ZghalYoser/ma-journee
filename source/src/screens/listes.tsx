import { useState } from 'react';
import type { ISO } from '@shared/dates.ts';
import { back, go } from '../lib/router.ts';
import { getState, patch, remove, save, toast, useRows } from '../lib/store.ts';
import { complete, today, uid, useNow } from '../lib/domain.ts';
import { Bar, Btn, CheckRow, Empty, Field, IconBtn, Pill, Screen, Toggle } from '../ui/kit.tsx';
interface Item { id: string; label: string; done: ISO | null }
export interface Liste { id: string; title: string; daily: boolean; items: Item[]; position: number }
/** Liste quotidienne : une case ne compte que le jour où elle a été cochée. */
const isDone = (l: Liste, i: Item, d: ISO) => (l.daily ? i.done === d : !!i.done);
export const left = (l: Liste, d: ISO) => l.items.filter((i) => !isDone(l, i, d)).length;
const MODELS: [string, boolean, string[]][] = [['Avant de partir', true, ['Clés', 'Téléphone', 'Portefeuille', 'Gourde', 'Repas']], ['Mon matin', true, ['Ouvrir les volets', 'Boire un verre d’eau', 'M’étirer', 'Préparer mon sac']], ['À faire cette semaine', false, []], ['Ma valise', false, ['Papiers', 'Chargeur', 'Trousse de toilette', 'Tenues', 'Chaussures']]];
const create = (title: string, daily: boolean, items: string[]) => { const id = uid(); save('lists', { id, title, daily, position: getState().rows.lists.length, items: items.map((label) => ({ id: uid(), label, done: null })) }); go('/listes/' + id); };
export function Listes() {
  const l = [...useRows<Liste>('lists')].sort((a, b) => a.position - b.position), d = useNow().date, [t, setT] = useState(''), models = MODELS.filter((m) => !l.some((x) => x.title === m[0]));
  return <Screen title="Mes checklists">{l.map((x) => { const n = left(x, d); return <Pill key={x.id} icon={x.items.length && !n ? 'check' : 'liste'} tint={x.items.length && !n ? 'menthe' : 'lavande'} onClick={() => go('/listes/' + x.id)}>{x.title}<br /><small>{x.items.length ? `${x.items.length - n} sur ${x.items.length}` : 'Vide'}{x.daily && ' · chaque jour'}</small></Pill>; })}{!l.length && <Empty icon="liste">Crée tes propres listes : avant de partir, une valise, tes petites choses à faire.</Empty>}
    <h2>Nouvelle liste</h2><form className="row" onSubmit={(e) => { e.preventDefault(); if (t.trim()) create(t.trim(), false, []); }}><div className="grow"><Field label="Nom de la liste" value={t} maxLength={80} onChange={(e) => setT(e.target.value)} /></div><Btn type="submit" disabled={!t.trim()} className="ajout">Créer</Btn></form>
    {models.length > 0 && <><h3>Partir d’un modèle</h3><div className="wrap">{models.map(([n, dy, i]) => <button key={n} type="button" className="chip" onClick={() => create(n, dy, i)}>{n}</button>)}</div></>}</Screen>;
}
export function ListeScreen({ id }: { id: string }) {
  const l = useRows<Liste>('lists').find((x) => x.id === id), d = useNow().date, [ed, setEd] = useState(false), [t, setT] = useState('');
  if (!l) return <Screen title="Checklist" parent="/listes"><Empty icon="liste">Cette liste n’existe plus.</Empty></Screen>;
  const put = (items: Item[]) => patch('lists', id, { items }), n = l.items.length - left(l, d), add = () => { if (t.trim()) put([...l.items, { id: uid(), label: t.trim(), done: null }]); setT(''); };
  const tick = (i: Item, v: boolean) => { const items = l.items.map((x) => (x.id === i.id ? { ...x, done: v ? today() : null } : x)); put(items); if (v && items.every((x) => isDone(l, x, d))) { complete('perso', `perso:liste:${id}:${d}`, l.title, d); toast('Tout est coché.'); } };
  const mv = (i: number) => { const a = [...l.items]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; put(a); };
  const form = <form className="row" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="in-t grow" aria-label="Nouvelle ligne" placeholder="Ajouter une ligne" value={t} maxLength={120} enterKeyHint="done" onChange={(e) => setT(e.target.value)} /><IconBtn n="plus" className="cercle" label="Ajouter la ligne" onClick={add} /></form>;
  if (ed) return <Screen title="Modifier la liste" parent="/listes" noBack><Field label="Nom" defaultValue={l.title} maxLength={80} onBlur={(e) => e.target.value.trim() && patch('lists', id, { title: e.target.value.trim() })} /><div className="row"><span className="grow"><b>Recommencer chaque jour</b><br /><small>Les cases se décochent toutes seules le lendemain.</small></span><Toggle label="Recommencer chaque jour" on={l.daily} onChange={(v) => patch('lists', id, { daily: v })} /></div>
    <ul className="col">{l.items.map((i, k) => <li key={i.id} className="carte row" style={{ padding: 6, gap: 4 }}><input className="in-t grow" aria-label={`Ligne ${k + 1}`} defaultValue={i.label} maxLength={120} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== i.label) put(l.items.map((x) => (x.id === i.id ? { ...x, label: v } : x))); }} />{k > 0 && <IconBtn n="haut" label={`Monter ${i.label}`} onClick={() => mv(k)} />}<IconBtn n="corbeille" label={`Retirer ${i.label}`} onClick={() => put(l.items.filter((x) => x.id !== i.id))} /></li>)}</ul>{form}<Btn icon="check" onClick={() => setEd(false)}>Terminer</Btn><Btn kind="lien" onClick={() => { const c = { ...l }; remove('lists', id); toast('Liste supprimée.', () => save('lists', c as never)); back('/listes'); }}>Supprimer cette liste</Btn></Screen>;
  return <Screen title={l.title} sub={l.daily ? 'Chaque jour' : undefined} parent="/listes" right={<IconBtn n="crayon" label="Modifier la liste" onClick={() => setEd(true)} />}>{l.items.length > 0 && <Bar v={n} max={l.items.length} label={`${n} sur ${l.items.length}`} />}<div className="col">{l.items.map((i) => <CheckRow key={i.id} on={isDone(l, i, d)} label={i.label} onChange={(v) => tick(i, v)} />)}</div>{form}{n > 0 && <Btn kind="lien" onClick={() => put(l.items.map((x) => ({ ...x, done: null })))}>Tout décocher</Btn>}</Screen>;
}
