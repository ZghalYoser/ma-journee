import { useSyncExternalStore } from 'react';
let depth = 0;
const read = () => (location.hash.startsWith('#/') ? location.hash.slice(1) : '/');
export const go = (p: string, replace = false) => { if (replace) { history.replaceState(null, '', '#' + p); dispatchEvent(new HashChangeEvent('hashchange')); } else { depth++; location.hash = p; } };
/** Retour naturel, ou vers l'écran parent si l'app s'est ouverte directement ici. */
export const back = (parent = '/') => { if (depth > 0) { depth--; history.back(); } else go(parent, true); };
export function useRoute() {
  const h = useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, read);
  const [p, q] = h.split('?'); return { path: h, parts: p.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(q ?? '') };
}
