import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
/** Magasin local : la base en ligne fait foi. Chaque écriture passe par une file conservée sur l'appareil jusqu'à confirmation du serveur. */
export const TABLES = ['settings', 'shifts', 'events', 'day_items', 'activities', 'checklists', 'routines', 'products', 'recipes', 'stock', 'menu', 'shopping', 'favorites', 'garden', 'wishes', 'outfits', 'outfit_choices', 'sessions', 'reminders', 'push_subscriptions', 'notifications', 'lists', 'photos', 'inspirations', 'clothes'] as const;
export type Table = (typeof TABLES)[number];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any> & { id: string };
type Op = { n: number; table: Table; id: string; row: Row | null };
type Rows = Record<Table, Row[]>;
const env = import.meta.env;
export const DEMO = env.VITE_DEMO === '1';
export const CONFIGURED = DEMO || !!(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_KEY);
/** Lu avant que la bibliothèque ne nettoie l'adresse : lien « mot de passe oublié » valide ou expiré. */
const HASH0 = location.hash, RECOVERY = /type=recovery/.test(HASH0) && !/error=/.test(HASH0);
export const LINK_ERROR = /error_code=|error=access_denied/.test(HASH0);
export const sb: SupabaseClient = createClient(env.VITE_SUPABASE_URL || 'http://localhost', env.VITE_SUPABASE_KEY || 'x', { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
const empty = () => Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Rows;
export interface State { rows: Rows; user: { id: string; email: string } | null; phase: 'demarrage' | 'connexion' | 'recuperation' | 'chargement' | 'pret'; pending: number; offline: boolean; stale: boolean; toast: { text: string; n: number; undo?: () => void } | null }
let S: State = { rows: empty(), user: null, phase: 'demarrage', pending: 0, offline: false, stale: false, toast: null };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { S = { ...S, ...p }; subs.forEach((f) => f()); };
export const getState = () => S;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => S);
export const useRows = <T = Row>(t: Table) => useStore().rows[t] as unknown as T[];
let mem: Record<string, string> = {};
const ls = { get: (k: string) => { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set: (k: string, v: string) => { mem[k] = v; try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } }, del: (k: string) => { delete mem[k]; try { localStorage.removeItem(k); } catch { /* idem */ } } };
export const local = ls;
let box: Op[] = [], seq = 0, busy = false;
const key = (k: string) => `dearme:${k}:${S.user?.id}`;
const persist = () => { ls.set(key('file'), JSON.stringify(box)); ls.set(key('copie'), JSON.stringify(S.rows)); };
const apply = (rows: Rows, o: Op): Rows => ({ ...rows, [o.table]: o.row ? [...rows[o.table].filter((r) => r.id !== o.id), o.row] : rows[o.table].filter((r) => r.id !== o.id) });
let tn = 0, tt = 0;
export function toast(text: string, undo?: () => void) { set({ toast: { text, n: ++tn, undo } }); clearTimeout(tt); tt = window.setTimeout(() => set({ toast: null }), undo ? 6000 : 3500); }
export const clearToast = () => set({ toast: null });

export function save(table: Table, row: Row) { push({ n: ++seq, table, id: row.id, row }); }
export function patch(table: Table, id: string, p: Partial<Row>, base: Partial<Row> = {}) { const cur = S.rows[table].find((r) => r.id === id); save(table, { ...base, ...cur, ...p, id }); }
export function remove(table: Table, id: string) { push({ n: ++seq, table, id, row: null }); }
function push(o: Op) {
  box = [...box.filter((x) => !(x.table === o.table && x.id === o.id) || (busy && x === box[0])), o];
  set({ rows: apply(S.rows, o), pending: DEMO ? 0 : box.length }); if (DEMO) box = []; persist(); void flush();
}
const strip = (r: Row) => { const { user_id: _u, updated_at: _d, ...x } = r; return x; };
const isNet = (e: { message?: string; code?: string } | null, status?: number) => !!e && (!status || status >= 500 || status === 408 || status === 429 || /fetch|network|load failed/i.test(e.message ?? ''));
export async function flush() {
  if (busy || DEMO || !S.user) return; busy = true;
  while (box.length) {
    const o = box[0];
    const r = await Promise.resolve(o.row ? sb.from(o.table).upsert(strip(o.row), { onConflict: 'user_id,id' }) : sb.from(o.table).delete().eq('id', o.id)).catch((e) => ({ error: e, status: 0 }));
    if (!r.error) { box = box.filter((x) => x !== o); set({ pending: box.length, offline: false }); persist(); continue; }
    if (isNet(r.error, r.status) || r.status === 401) { set({ offline: isNet(r.error, r.status) }); break; }
    console.error('écriture refusée', o.table, r.error); box = box.filter((x) => x !== o); set({ pending: box.length }); persist();
    toast('Cette modification n’a pas pu être enregistrée.'); await refresh(true);
  }
  busy = false;
}
export async function refresh(force = false): Promise<boolean> {
  if (DEMO || !S.user || (!force && box.length)) return false;
  const uid = S.user.id;
  const res = await Promise.all(TABLES.map((t) => { let q = sb.from(t).select('*'); if (t === 'notifications') q = q.order('due_at', { ascending: false }).limit(60); else q = q.order('id').limit(5000); return Promise.resolve(q).catch((e) => ({ data: null, error: e, status: 0 })); }));
  if (S.user?.id !== uid) return false;
  if (res.some((r) => r.error)) { const e = res.find((r) => r.error)!; set({ offline: isNet(e.error, e.status), stale: true }); return false; }
  let rows = Object.fromEntries(TABLES.map((t, i) => [t, res[i].data])) as unknown as Rows;
  for (const o of box) rows = apply(rows, o);
  set({ rows, offline: false, stale: false }); persist(); return true;
}
async function enter(user: { id: string; email: string }) {
  if (S.user?.id === user.id && S.phase === 'pret') return;
  set({ user, phase: 'chargement', rows: empty() });
  try { box = JSON.parse(ls.get(key('file')) ?? '[]'); } catch { box = []; }
  seq = Math.max(0, ...box.map((o) => o.n)); set({ pending: box.length });
  if (await refresh(true)) { set({ phase: 'pret' }); void flush(); return; }
  const c = ls.get(key('copie')); if (c) { set({ rows: { ...empty(), ...JSON.parse(c) }, phase: 'pret', stale: true }); }
}
export const retry = async () => { if (S.phase === 'chargement' && S.user) { const u = S.user; set({ user: null }); await enter(u); } else { await flush(); await refresh(); } };
export function start() {
  if (DEMO) { set({ user: { id: 'demo', email: 'Aperçu' } }); const c = ls.get(key('copie')); set({ rows: { ...empty(), ...(c ? JSON.parse(c) : {}) }, phase: 'pret' }); return; }
  let recovery = RECOVERY; if (LINK_ERROR) history.replaceState(null, '', location.pathname);
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') recovery = true;
    if (ev === 'USER_UPDATED' || ev === 'SIGNED_OUT') recovery = false;
    const u = session?.user;
    setTimeout(() => { if (u && recovery) set({ phase: 'recuperation' }); else if (u) void enter({ id: u.id, email: u.email ?? '' }); else set({ user: null, phase: 'connexion', rows: empty(), pending: 0 }); });
  });
  const wake = () => { if (document.visibilityState === 'visible' && S.phase === 'pret') void flush().then(() => refresh()); };
  document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake); window.addEventListener('offline', () => set({ offline: true }));
  setInterval(() => { if (box.length) void flush(); }, 15000);
}
export async function signOut() {
  if (DEMO) return toast('Aperçu : la connexion sera active dans la version en ligne.');
  await flush(); if (box.length && !confirm('Des modifications attendent encore la connexion. Te déconnecter les effacera. Continuer ?')) return;
  const e = await unsubscribePush().catch(() => null); void e;
  ls.del(key('file')); ls.del(key('copie')); box = []; await sb.auth.signOut({ scope: 'local' });
}
export async function wipe() {
  if (!DEMO) { const { data: f } = await sb.storage.from('photos').list(S.user!.id, { limit: 1000 }); if (f?.length) { const d = await sb.storage.from('photos').remove(f.map((x) => `${S.user!.id}/${x.name}`)); if (d.error) throw d.error; } const { error } = await sb.rpc('effacer_mes_donnees'); if (error) throw error; }
  box = []; set({ rows: empty(), pending: 0 }); persist();
}
/* ---------- Photos privées ---------- */
const urls = new Map<string, { url: string; exp: number }>();
export async function photoUrl(ref: string): Promise<string | null> {
  const h = urls.get(ref); if (h && h.exp > Date.now()) return h.url;
  const { data } = await sb.storage.from('photos').createSignedUrls([ref], 3600); const u = data?.[0]?.signedUrl; if (!u) return null;
  urls.set(ref, { url: u, exp: Date.now() + 3000e3 }); return u;
}
/** Réduit l'image (ce qui retire aussi la géolocalisation) puis l'envoie dans l'espace privé. */
export async function uploadPhoto(file: File, max = 1200): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), lim = DEMO ? 480 : max, k = Math.min(1, lim / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  if (DEMO) return c.toDataURL('image/jpeg', 0.7);
  const blob = await new Promise<Blob>((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error('image'))), 'image/jpeg', 0.82)), path = `${S.user!.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error; return path;
}
/** Supprime le fichier, sauf si une autre fiche l'utilise encore. */
export const deletePhoto = (ref?: string | null) => { if (!DEMO && ref?.includes('/') && !/^(data|https):/.test(ref) && TABLES.reduce((n, t) => n + S.rows[t].filter((r) => r.photo === ref || r.avatar === ref || r.sport?.why_photo === ref).length, 0) <= 1) void sb.storage.from('photos').remove([ref]); };
/* ---------- Notifications push ---------- */
const b64 = (s: string) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export type PushState = 'indisponible' | 'installer' | 'refuse' | 'inactif' | 'actif';
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
export async function pushState(): Promise<PushState> {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), alone = matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (ios && !alone) return 'installer';
  if (DEMO || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'indisponible';
  if (Notification.permission === 'denied') return 'refuse';
  const r = await navigator.serviceWorker.getRegistration(), s = await r?.pushManager.getSubscription(); if (!s) return 'inactif';
  const id = await sha(s.endpoint); return S.rows.push_subscriptions.some((x) => x.id === id) ? 'actif' : 'inactif';
}
export async function subscribePush(): Promise<PushState> {
  if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'refuse' : 'inactif';
  const { data, error } = await sb.functions.invoke('send-reminders', { body: { action: 'cle' } }); if (error || !data?.publicKey) throw new Error('clé');
  const r = await navigator.serviceWorker.ready; await (await r.pushManager.getSubscription())?.unsubscribe();
  const s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(data.publicKey) }), j = s.toJSON();
  save('push_subscriptions', { id: await sha(s.endpoint), endpoint: s.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth }); await flush(); return 'actif';
}
export async function unsubscribePush() { if (DEMO || !('serviceWorker' in navigator)) return; const s = await (await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription(); if (s) { remove('push_subscriptions', await sha(s.endpoint)); await flush(); await s.unsubscribe(); } }
