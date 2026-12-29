-- Images choisies par la propriétaire : remplacement d'un visuel de l'app, et carnet d'inspirations cuisine.
create table public.photos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, photo text not null,
  updated_at timestamptz not null default now(), primary key (user_id, id));
create table public.inspirations (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, photo text, title text not null default '' check (length(title) <= 80),
  kind text not null default 'plat' check (kind in ('plat','boisson')), note text not null default '', link text not null default '', created text not null default '',
  updated_at timestamptz not null default now(), primary key (user_id, id));
do $$ declare t text; begin
  foreach t in array array['photos','inspirations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy proprietaire on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch()', t);
  end loop;
end $$;

create or replace function public.effacer_mes_donnees() returns void language plpgsql security invoker set search_path = '' as $$
declare t text; begin
  if auth.uid() is null then raise exception 'non connectée'; end if;
  foreach t in array array['settings','shifts','events','day_items','activities','checklists','routines','products','recipes','stock','menu','shopping','favorites','garden','wishes','outfits','outfit_choices','sessions','reminders','push_subscriptions','notifications','lists','photos','inspirations'] loop
    execute format('delete from public.%I where user_id = auth.uid()', t);
  end loop;
end $$;
