-- Planification des rappels toutes les 5 minutes. À exécuter une fois, après le déploiement de send-reminders.
-- Le secret est lu dans prive.config au moment de l'appel : rien à recopier. Remplacer seulement <REF>.
create extension if not exists pg_cron;
create extension if not exists pg_net;
insert into prive.config values ('rappels_url', 'https://<REF>.supabase.co/functions/v1/send-reminders') on conflict (cle) do update set valeur = excluded.valeur;
select cron.schedule('dearme-rappels', '*/5 * * * *', $$
  select net.http_post(
    url := (select valeur from prive.config where cle = 'rappels_url'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select valeur from prive.config where cle = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 20000);
$$);
select cron.schedule('dearme-menage', '17 3 * * *', $$ delete from public.notifications where due_at < now() - interval '30 days'; delete from cron.job_run_details where end_time < now() - interval '7 days'; $$);
