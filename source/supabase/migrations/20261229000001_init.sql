-- Dear Me — schéma initial. Chaque ligne appartient à une personne ; la RLS s'applique partout.
create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;

create table public.settings (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null check (id = 'me'),
  display_name text not null default '' check (length(display_name) <= 60), avatar text, onboarded boolean not null default false,
  timezone text not null default 'Europe/Paris',
  home_city text not null default 'Nice', home_lat double precision not null default 43.7102, home_lon double precision not null default 7.262,
  work_city text not null default 'Monaco', commute_min int not null default 45 check (commute_min between 0 and 240),
  persons int not null default 2 check (persons between 1 and 12),
  hours jsonb not null default '{}', sleep jsonb not null default '{}', shift_codes jsonb not null default '{}',
  sport jsonb not null default '{}', wellbeing jsonb not null default '{}', garden jsonb not null default '{}', reduced_motion boolean not null default false,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.shifts (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, date date not null,
  kind text not null check (kind in ('matin','apresmidi','nuit','repos','autre')), starts text, ends text, source text not null default 'manuel',
  updated_at timestamptz not null default now(), primary key (user_id, id), check (id = date::text),
  check (kind = 'repos' or (starts ~ '^\d\d:\d\d$' and ends ~ '^\d\d:\d\d$')));
create table public.events (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, date date not null,
  title text not null, starts text not null check (starts ~ '^\d\d:\d\d$'), ends text not null check (ends ~ '^\d\d:\d\d$'),
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.day_items (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, date date not null, key text not null,
  kind text not null, title text not null, minutes int not null default 10, time text check (time is null or time ~ '^\d\d:\d\d$'),
  status text not null default 'active' check (status in ('active','done','skipped','deleted','moved')), moved_to date, custom boolean not null default false, ref text,
  updated_at timestamptz not null default now(), primary key (user_id, id), unique (user_id, date, key));
-- Une ligne par activité terminée : l'identifiant unique interdit de compter deux fois.
create table public.activities (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, date date not null,
  universe text not null check (universe in ('beaute','sport','cuisine','spirituel','perso')), label text not null default '',
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.checklists (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, list text not null, date date not null,
  checked jsonb not null default '[]', skipped jsonb not null default '[]', finished boolean not null default false,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.routines (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, steps jsonb not null,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.products (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, name text not null, photo text, available boolean not null default true,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.recipes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, title text not null, kind text not null check (kind in ('plat','boisson')),
  minutes int not null check (minutes > 0), servings int not null check (servings > 0), ingredients jsonb not null, steps jsonb not null, photo text,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.stock (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, name text not null, place text not null check (place in ('frigo','congelateur','placard')),
  available boolean not null default false, custom boolean not null default false,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.menu (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, recipe_id text not null, date_from date not null, date_to date not null,
  meals int not null default 1 check (meals between 1 and 21), persons int not null default 2 check (persons between 1 and 12), batches int not null default 1 check (batches >= 1),
  updated_at timestamptz not null default now(), primary key (user_id, id), check (date_to >= date_from and batches <= meals));
create table public.shopping (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, week date not null, ingredient text, label text not null default '', quantity text not null default '',
  aisle text not null default 'epicerie', manual boolean not null default false, checked boolean not null default false,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, type text not null, ref text not null, label text not null default '',
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.garden (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, kind text not null check (kind in ('fleur','decor')), item text not null,
  cost int not null default 0, x real not null default 50, y real not null default 80, placed boolean not null default true,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.wishes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, title text not null, photo text, price numeric check (price >= 0), budget numeric check (budget >= 0),
  threshold int not null default 3 check (threshold >= 1), received boolean not null default false,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.outfits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, title text not null, photo text, warmth text not null default 'froid' check (warmth in ('froid','doux','chaud')), pieces text not null default '',
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.outfit_choices (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, outfit_id text not null,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.sessions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, date date not null, program jsonb not null, position int not null default 0, remaining int not null default 0,
  status text not null default 'en_cours' check (status in ('en_cours','abandonnee','terminee')),
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.reminders (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, enabled boolean not null default true, time text check (time is null or time ~ '^\d\d:\d\d$'),
  per_day int not null default 1 check (per_day between 1 and 6), frequency text not null default 'jours' check (frequency in ('jours','travail','repos','hebdo')), weekday int not null default 0 check (weekday between 0 and 6),
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.push_subscriptions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, endpoint text not null, p256dh text not null, auth text not null,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.notifications (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, category text not null, title text not null, body text not null, url text not null default '#/',
  due_at timestamptz not null default now(), read boolean not null default false, push_status text,
  updated_at timestamptz not null default now(), primary key (user_id, id));

do $$ declare t text; begin
  foreach t in array array['settings','shifts','events','day_items','activities','checklists','routines','products','recipes','stock','menu','shopping','favorites','garden','wishes','outfits','outfit_choices','sessions','reminders','push_subscriptions','notifications'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy proprietaire on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch()', t);
  end loop;
end $$;

-- Efface toutes les données de la personne connectée (le compte reste).
create or replace function public.effacer_mes_donnees() returns void language plpgsql security invoker set search_path = '' as $$
declare t text; begin
  if auth.uid() is null then raise exception 'non connectée'; end if;
  foreach t in array array['settings','shifts','events','day_items','activities','checklists','routines','products','recipes','stock','menu','shopping','favorites','garden','wishes','outfits','outfit_choices','sessions','reminders','push_subscriptions','notifications'] loop
    execute format('delete from public.%I where user_id = auth.uid()', t);
  end loop;
end $$;
revoke all on function public.effacer_mes_donnees() from public, anon;
grant execute on function public.effacer_mes_donnees() to authenticated;
