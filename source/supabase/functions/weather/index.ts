// Météo prévue à une date et une heure (Open-Meteo, sans clé). Fournisseur remplaçable par WEATHER_BASE_URL.
import { createClient } from 'npm:@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Content-Type': 'application/json' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: cors });
const BASE = Deno.env.get('WEATHER_BASE_URL') ?? 'https://api.open-meteo.com';
Deno.serve({ port: Number(Deno.env.get('LOCAL_PORT') ?? 8000) }, async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
  const { data } = await sb.auth.getUser((req.headers.get('authorization') ?? '').replace('Bearer ', ''));
  if (!data?.user) return json({ error: 'non autorisée' }, 401);
  const b = await req.json().catch(() => null);
  const lat = Number(b?.lat), lon = Number(b?.lon), hour = Number(b?.hour);
  if (!b || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180) || !/^\d{4}-\d\d-\d\d$/.test(b.date) || !(hour >= 0 && hour < 24)) return json({ error: 'demande invalide' }, 400);
  try {
    const q = new URLSearchParams({ latitude: String(lat), longitude: String(lon), hourly: 'temperature_2m,precipitation_probability,weather_code', timezone: b.timezone || 'Europe/Paris', start_date: b.date, end_date: b.date });
    const r = await fetch(`${BASE}/v1/forecast?${q}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const h = (await r.json()).hourly, i = h.time.indexOf(`${b.date}T${String(Math.floor(hour)).padStart(2, '0')}:00`);
    if (i < 0 || h.temperature_2m[i] == null) throw new Error('heure absente');
    return json({ temp: Math.round(h.temperature_2m[i]), rain: h.precipitation_probability[i] ?? null, code: h.weather_code[i] ?? null, hour: Math.floor(hour), source: 'Open-Meteo' });
  } catch (e) { console.error('meteo', e); return json({ error: 'météo indisponible' }, 502); }
});
