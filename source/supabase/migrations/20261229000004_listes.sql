-- Checklists personnelles : ponctuelles, ou remises à zéro chaque jour.
create table public.lists (
  user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, title text not null check (length(title) between 1 and 80),
  daily boolean not null default false, items jsonb not null default '[]', position int not null default 0,
  updated_at timestamptz not null default now(), primary key (user_id, id));
alter table public.lists enable row level security;
alter table public.lists force row level security;
create policy proprietaire on public.lists for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.lists from anon;
grant select, insert, update, delete on public.lists to authenticated;
grant all on public.lists to service_role;
create trigger touch before update on public.lists for each row execute function public.touch();

create or replace function public.effacer_mes_donnees() returns void language plpgsql security invoker set search_path = '' as $$
declare t text; begin
  if auth.uid() is null then raise exception 'non connectée'; end if;
  foreach t in array array['settings','shifts','events','day_items','activities','checklists','routines','products','recipes','stock','menu','shopping','favorites','garden','wishes','outfits','outfit_choices','sessions','reminders','push_subscriptions','notifications','lists'] loop
    execute format('delete from public.%I where user_id = auth.uid()', t);
  end loop;
end $$;
