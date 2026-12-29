import { useEffect, useState } from 'react';
import type { ISO } from '@shared/dates.ts';
import { patch, remove, toast, useRows } from '../lib/store.ts';
import { today, uid } from '../lib/domain.ts';
import { Icon } from '../ui/icons.tsx';
interface Item { id: string; label: string; done: ISO | null }
interface Liste { id: string; title: string; daily: boolean; items: Item[]; position: number }
export const resteAFaire = (l: Record<string, any>[]) => ((l.find((x) => x.id === TODO)?.items ?? []) as Item[]).filter((i) => !i.done).length;
/** La liste « À faire » : on écrit, on coche. Une seule liste, directement sur l'accueil. */
export const TODO = 'todo';
export function AFaire() {
  const tout = useRows<Liste>('lists'), l = tout.find((x) => x.id === TODO), it = l?.items ?? [], [t, setT] = useState(''), put = (items: Item[]) => patch('lists', TODO, { items }, { title: 'À faire', daily: false, position: 0 }), ouvert = it.filter((i) => !i.done), fait = it.filter((i) => i.done);
  // Les anciennes listes séparées rejoignent celle-ci, sans rien perdre.
  useEffect(() => { const o = tout.filter((x) => x.id !== TODO); if (!o.length) return; put([...it, ...o.flatMap((x) => (x.items.length ? x.items.map((i) => ({ ...i, done: x.daily ? null : i.done })) : [{ id: uid(), label: x.title, done: null }]))]); for (const x of o) remove('lists', x.id); }, [tout.length]);
  const row = (i: Item) => <li key={i.id} className={i.done ? 'fait' : undefined}><button type="button" role="checkbox" aria-checked={!!i.done} aria-label={i.label} onClick={() => put(it.map((x) => (x.id === i.id ? { ...x, done: i.done ? null : today() } : x)))}><i className={i.done ? 'rond plein' : 'rond'}>{i.done && <Icon n="check" size={17} />}</i><span>{i.label}</span></button></li>;
  return <section className="todo" aria-label="À faire"><div className="nav7"><h2>À faire</h2>{fait.length > 0 && <button type="button" className="eff" onClick={() => { const c = it; put(ouvert); toast('C’est effacé.', () => put(c)); }}>Effacer ce qui est fait</button>}</div>
    <form onSubmit={(e) => { e.preventDefault(); const v = t.trim(); if (v) put([...it, { id: uid(), label: v, done: null }]); setT(''); }}><input id="a-faire" aria-label="Nouvelle chose à faire" placeholder="Écris une chose à faire" value={t} maxLength={120} enterKeyHint="done" onChange={(e) => setT(e.target.value)} /><button type="submit" className="ib" aria-label="Ajouter à ma liste"><Icon n="plus" size={24} /></button></form>
    {it.length > 0 && <ul>{[...ouvert, ...fait].map(row)}</ul>}</section>;
}
