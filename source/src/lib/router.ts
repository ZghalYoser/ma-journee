import { useSyncExternalStore } from 'react';
let depth = 0;
const read = () => (location.hash.startsWith('#/') ? location.hash.slice(1) : '/');
/** Position de lecture : en haut sur une nouvelle page, là où l'on était en revenant en arrière (bouton ou geste de l'iPhone). */
const pos = new Map<string, number>(), page = () => read().split('?')[0]; let avance = true, ici = page();
if (typeof window !== 'undefined') { history.scrollRestoration = 'manual'; addEventListener('scroll', () => { if (page() === ici) pos.set(ici, scrollY); }, { passive: true }); }
export function placer() { const p = page(), y = avance ? 0 : pos.get(p) ?? 0; ici = p; avance = false; scrollTo(0, y); if (y) { let n = 0; const f = () => { if (page() === p && Math.abs(scrollY - y) > 2 && n++ < 20) { scrollTo(0, y); requestAnimationFrame(f); } }; requestAnimationFrame(f); } }
export const go = (p: string, replace = false) => { if (replace) { history.replaceState(null, '', '#' + p); dispatchEvent(new HashChangeEvent('hashchange')); } else { depth++; avance = p.split('?')[0] !== page(); location.hash = p; } };
/** Retour naturel, ou vers l'écran parent si l'app s'est ouverte directement ici. */
export const back = (parent = '/') => { if (depth > 0) { depth--; history.back(); } else { avance = true; go(parent, true); } };
export function useRoute() {
  const h = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, read);
  const [p, q] = h.split('?'); return { path: h, parts: p.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(q ?? '') };
}
