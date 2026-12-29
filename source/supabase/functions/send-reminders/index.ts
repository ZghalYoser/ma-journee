// Appelée toutes les 5 minutes par pg_cron. Calcule les rappels dus, écarte ceux qui tombent pendant le sommeil,
// enregistre chacun une seule fois (clé unique) puis l'envoie aux appareils abonnés.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { addDays, localNow } from '../_shared/dates.ts';
import { loadCtx } from '../_shared/context.ts';
import { dueNow, remindersFor } from '../_shared/reminders.ts';
import { mergeDay, propose } from '../_shared/planning.ts';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Content-Type': 'application/json' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: cors });
const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const must = <T>(r: { data: T | null; error: unknown }) => { if (r.error) throw r.error; return r.data as T; };

async function vapid(): Promise<{ publicKey: string; privateKey: string }> {
  const v = must(await sb.rpc('config_lire', { p_cle: 'vapid' })) as string | null;
  return JSON.parse(v ?? must(await sb.rpc('config_initialiser', { p_cle: 'vapid', p_valeur: JSON.stringify(webpush.generateVAPIDKeys()) })) as string);
}
async function send(user: string, payload: unknown): Promise<string> {
  const subs = must(await sb.from('push_subscriptions').select('*').eq('user_id', user));
  if (!subs.length) return 'cloche';
  const k = await vapid(); let ok = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 1800, vapidDetails: { subject: 'https://github.com/ZghalYoser', ...k } });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      console.error('push', code ?? e);
      if (code === 404 || code === 410) await sb.from('push_subscriptions').delete().eq('user_id', user).eq('id', s.id);
    }
  }
  return ok ? 'envoye' : 'echec';
}
Deno.serve({ port: Number(Deno.env.get('LOCAL_PORT') ?? 8000) }, async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (req.headers.get('x-cron-secret') === null) { // appels de l'application, avec sa session
      const { data } = await sb.auth.getUser((req.headers.get('authorization') ?? '').replace('Bearer ', ''));
      if (!data?.user) return json({ error: 'non autorisée' }, 401);
      const b = await req.json().catch(() => ({}));
      if (b.action === 'cle') return json({ publicKey: (await vapid()).publicKey });
      if (b.action === 'essai') return json({ status: await send(data.user.id, { title: 'Petit Bout', body: 'Coucou, c’est moi. Je t’écrirai ici.', url: '#/profil/notifications', tag: 'essai' }) });
      return json({ error: 'action inconnue' }, 400);
    }
    const secret = must(await sb.rpc('config_lire', { p_cle: 'cron_secret' }));
    if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'non autorisée' }, 401);
    const at = Deno.env.get('TEST_MODE') === '1' && req.headers.get('x-test-now') ? new Date(req.headers.get('x-test-now')!) : new Date();
    const users = must(await sb.from('settings').select('*').eq('onboarded', true));
    let sent = 0;
    for (const u of users) {
      const now = localNow(u.timezone, at), from = addDays(now.date, -8), to = addDays(now.date, 8);
      const get = async (t: string, dated = true) => { let q = sb.from(t).select('*').eq('user_id', u.user_id); if (dated) q = q.gte('date', from).lte('date', to); return must(await q); };
      const [shifts, events, rows, prefs, lists] = await Promise.all([get('shifts'), get('events'), get('day_items'), get('reminders', false), get('checklists')]);
      const { ctx, reminderPrefs, weekDone, nom } = loadCtx(u, shifts, events, prefs, lists);
      const due = dueNow(now, (d) => remindersFor(d, reminderPrefs, mergeDay(d, propose(d, ctx, weekDone(d)), rows), ctx, nom));
      for (const r of due) {
        const ins = must(await sb.from('notifications').upsert({ user_id: u.user_id, id: r.id, category: r.category, title: r.title, body: r.body, url: r.url, due_at: at.toISOString() }, { onConflict: 'user_id,id', ignoreDuplicates: true }).select('id'));
        if (!ins.length) continue; // déjà traité
        const status = await send(u.user_id, { title: r.title, body: r.body, url: r.url, tag: r.id });
        await sb.from('notifications').update({ push_status: status }).eq('user_id', u.user_id).eq('id', r.id); sent++;
      }
    }
    return json({ ok: true, sent });
  } catch (e) { console.error(e); return json({ error: 'erreur interne' }, 500); }
});
