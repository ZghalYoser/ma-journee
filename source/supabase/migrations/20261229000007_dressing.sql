-- Mon dressing : les vêtements photographiés par la propriétaire, à partir desquels l'app compose les tenues.
create table public.clothes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, photo text not null, name text not null default '' check (length(name) <= 80),
  type text not null check (type in ('haut','bas','robe','veste','chaussures','sac','foulard')), color text not null default '', warmth text not null default 'tout' check (warmth in ('froid','doux','chaud','tout')), created text not null default '',
  updated_at timestamptz not null default now(), primary key (user_id, id));
alter table public.clothes enable row level security;
alter table public.clothes force row level security;
create policy proprietaire on public.clothes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.clothes from anon;
grant select, insert, update, delete on public.clothes to authenticated;
grant all on public.clothes to service_role;
create trigger touch before update on public.clothes for each row execute function public.touch();
create or replace function public.effacer_mes_donnees() returns void language plpgsql security invoker set search_path = '' as $$
declare t text; begin
  if auth.uid() is null then raise exception 'non connectée'; end if;
  foreach t in array array['settings','shifts','events','day_items','activities','checklists','routines','products','recipes','stock','menu','shopping','favorites','garden','wishes','outfits','outfit_choices','sessions','reminders','push_subscriptions','notifications','lists','photos','inspirations','clothes'] loop
    execute format('delete from public.%I where user_id = auth.uid()', t);
  end loop;
end $$;
