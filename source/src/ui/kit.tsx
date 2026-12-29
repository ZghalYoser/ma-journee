import { useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react';
import { back, go, useRoute } from '../lib/router.ts';
import { clearToast, DEMO, photoUrl, remove, retry, save, toast, uploadPhoto, useStore } from '../lib/store.ts';
import { useFav } from '../lib/domain.ts';
import { Icon } from './icons.tsx';
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
const embedded = (window as unknown as { __IMG?: Record<string, string> }).__IMG;
export const img = (n: string) => embedded?.[n] ?? `./img/${n}.webp`;
export function Photo({ src, alt = '', className, style }: { src?: string | null; alt?: string; className?: string; style?: CSSProperties }) {
  const priv = !!src && src.includes('/') && !src.startsWith('data:'), [u, set] = useState<string | null>(null), [ko, setKo] = useState(false);
  useEffect(() => { setKo(false); if (!priv) return; let on = true; void photoUrl(src!).then((x) => on && (x ? set(x) : setKo(true))); return () => { on = false; }; }, [src, priv]);
  const url = !src ? null : src.startsWith('data:') ? src : priv ? u : img(src);
  return url && !ko ? <img className={cx('photo', className)} src={url} alt={alt} style={style} decoding="async" onError={() => setKo(true)} /> : <div className={cx('photo', 'vide', className)} style={style} role={alt ? 'img' : undefined} aria-label={alt || undefined}><Icon n="image" /></div>;
}
export function IconBtn({ n, label, onClick, active, fill, className }: { n: string; label: string; onClick: () => void; active?: boolean; fill?: boolean; className?: string }) { return <button type="button" className={cx('ib', className)} aria-label={label} aria-pressed={active} onClick={onClick}><Icon n={n} size={24} fill={fill} /></button>; }
export function Fav({ type, id, label }: { type: string; id: string; label: string }) { const on = useFav(type, id); return <IconBtn n="coeur" fill={on} active={on} className="fav" label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => (on ? remove('favorites', `${type}:${id}`) : save('favorites', { id: `${type}:${id}`, type, ref: id, label }))} />; }
export function Screen({ title, sub, parent = '/', right, children, noBack, className }: { title: string; sub?: ReactNode; parent?: string; right?: ReactNode; children: ReactNode; noBack?: boolean; className?: string }) {
  const h = useRef<HTMLHeadingElement>(null), { path } = useRoute();
  useEffect(() => { document.title = `${title} · Dear Me`; h.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [path.split('?')[0]]);
  return <main className={cx('screen', className)}><header className="top"><div className="side">{!noBack && <IconBtn n="retour" label="Retour" onClick={() => back(parent)} />}</div><div className="ttl"><h1 ref={h} tabIndex={-1}>{title}</h1>{sub && <p>{sub}</p>}</div><div className="side end">{right}</div></header><Status />{children}</main>;
}
export function Status() {
  const s = useStore(); if (DEMO) return null;
  if (s.offline || s.stale) return <button className="etat" onClick={() => void retry()}><Icon n="horsligne" size={18} /><span>{s.pending ? `Hors connexion · ${s.pending} modification${s.pending > 1 ? 's' : ''} en attente` : 'Hors connexion · dernières données connues'}</span><b>Réessayer</b></button>;
  return null;
}
export function Btn({ children, icon, kind = 'plein', onClick, type = 'button', disabled, className }: { children: ReactNode; icon?: string; kind?: 'plein' | 'contour' | 'lien' | 'doux'; onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean; className?: string }) { return <button type={type} className={cx('btn', kind, className)} onClick={onClick} disabled={disabled}>{icon && <Icon n={icon} size={20} />}<span>{children}</span></button>; }
export function Pill({ icon, tint = 'rose', children, time, onClick, end, done, label }: { icon?: string; tint?: string; children: ReactNode; time?: string | null; onClick?: () => void; end?: ReactNode; done?: boolean; label?: string }) {
  const c = <>{icon && <Icon n={icon} size={23} className="pi" />}{time && <span className="ph">{time}</span>}<span className="pt">{children}</span>{end !== undefined ? end : onClick && <Icon n="chevron" size={20} />}</>;
  return onClick ? <button type="button" className={cx('pill', tint, done && 'fait')} onClick={onClick} aria-label={label}>{c}</button> : <div className={cx('pill', tint, done && 'fait')}>{c}</div>;
}
export const Chip = ({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick: () => void }) => <button type="button" className={cx('chip', on && 'on')} aria-pressed={!!on} onClick={onClick}>{children}</button>;
export function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) { return <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx('toggle', on && 'on')} onClick={() => onChange(!on)}><i /></button>; }
export function CheckRow({ on, label, icon, onChange, sub, square, thumb, end, strong }: { on: boolean; label: string; icon?: string; onChange: (v: boolean) => void; sub?: ReactNode; square?: boolean; thumb?: string; end?: ReactNode; strong?: boolean }) {
  return <button type="button" role="checkbox" aria-checked={on} className={cx('ck', on && 'on', square && 'carre', strong && 'cur')} onClick={() => onChange(!on)}>{square && <i className="box">{on && <Icon n="check" size={16} />}</i>}{thumb ? <img src={img(thumb)} alt="" className="th" /> : icon ? <Icon n={icon} size={27} className="ci" /> : null}<span className="cl"><b>{label}</b>{sub && <small>{sub}</small>}</span>{end}{!square && <i className="rond">{on && <Icon n="check" size={16} />}</i>}</button>;
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return <dialog ref={r} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === r.current && onClose()}><div className="in"><header><h2 id={id}>{title}</h2><IconBtn n="croix" label="Fermer" onClick={onClose} /></header>{children}</div></dialog>;
}
export function Field({ label, hint, ...p }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) { const id = useId(); return <div className="field"><label htmlFor={id}>{label}</label><input id={id} {...p} />{hint && <small>{hint}</small>}</div>; }
export function Stepper({ label, value, min = 1, max = 20, step = 1, onChange, fmt = String }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (n: number) => void; fmt?: (n: number) => string }) { return <div className="stepper" role="group" aria-label={label}><span>{label}</span><button type="button" aria-label={`Moins : ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button><output aria-live="polite">{fmt(value)}</output><button type="button" aria-label={`Plus : ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button></div>; }
export function PhotoInput({ value, onChange, label = 'Ajouter une photo' }: { value: string | null; onChange: (v: string) => void; label?: string }) {
  const [b, setB] = useState(false);
  return <label className="photo-in">{value ? <Photo src={value} alt="Photo choisie" /> : <span className="zone"><Icon n="camera" size={28} /></span>}<span className="btn contour"><span>{b ? 'Envoi…' : value ? 'Changer la photo' : label}</span></span><input type="file" accept="image/*" className="sr" disabled={b} onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setB(true); try { onChange(await uploadPhoto(f)); } catch { toast('La photo n’a pas pu être envoyée.'); } setB(false); }} /></label>;
}
export const Empty = ({ icon, children, action }: { icon: string; children: ReactNode; action?: ReactNode }) => <div className="empty"><Icon n={icon} size={34} /><p>{children}</p>{action}</div>;
export const Bar = ({ v, max, label }: { v: number; max: number; label: string }) => <div className="bar"><span>{label}</span><div role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={max} aria-label={label}><i style={{ width: `${max ? (v / max) * 100 : 0}%` }} /></div></div>;
export function PhotoCard({ src, label, onClick, tag, className, action }: { src: string; label: string; onClick: () => void; tag?: string; className?: string; action?: ReactNode }) { return <button type="button" className={cx('pc', className)} onClick={onClick}><Photo src={src} />{tag && <em>{tag}</em>}<span>{label}</span>{action}</button>; }
export function Dish({ src, label, onClick, badge }: { src: string; label: string; onClick: () => void; badge?: 'ok' | 'panier' }) { return <button type="button" className="dish" onClick={onClick}><Photo src={src} />{badge && <i className={cx('badge', badge)} role="img" aria-label={badge === 'ok' ? 'Tout est en stock' : 'À compléter'}><Icon n={badge === 'ok' ? 'check' : 'panier'} size={18} /></i>}<span>{label}</span></button>; }
export const Logo = ({ big }: { big?: boolean }) => <span className={cx('logo', big && 'big')} role="img" aria-label="Dear Me">Dear Me<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 20.500C7 16.500 3 13 3 8.800 3 6 5 4.200 7.300 4.200c2 0 3.600 1.200 4.700 3.300 1-2.300 2.900-3.700 5-3.500 2.400.2 4 2.200 3.700 4.900-.4 4-4 7.600-8.200 11.600Z" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
export function Toast() { const t = useStore().toast; return <div className="toasts" aria-live="polite">{t && <div key={t.n} className="toast"><span>{t.text}</span>{t.undo && <button onClick={() => { t.undo!(); clearToast(); }}>Annuler</button>}</div>}</div>; }
const TABS = [['', 'Accueil', 'maison'], ['rituels', 'Rituels', 'lotus'], ['cuisine', 'Cuisine', 'toque'], ['planning', 'Planning', 'calendrier'], ['jardin', 'Jardin', 'pousse']] as const;
export function Tabs() { const { parts, path } = useRoute(), cur = TABS.some((t) => t[0] === parts[0]) ? parts[0] : parts.length ? null : ''; return <nav className="tabs" aria-label="Navigation principale">{TABS.map(([p, l, i]) => <button key={p} type="button" aria-current={cur === p ? 'page' : undefined} onClick={() => (path === '/' + p ? scrollTo({ top: 0 }) : go('/' + p))}><Icon n={i} size={25} /><span>{l}</span></button>)}</nav>; }
