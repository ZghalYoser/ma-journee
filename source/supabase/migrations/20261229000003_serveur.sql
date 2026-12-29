-- Configuration du serveur : clés push et secret du planificateur. Jamais exposée à l'application.
create schema if not exists prive;
revoke all on schema prive from public, anon, authenticated;
create table prive.config (cle text primary key, valeur text not null);
insert into prive.config values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
create or replace function public.config_lire(p_cle text) returns text language sql stable security definer set search_path = '' as $$ select valeur from prive.config where cle = p_cle $$;
-- N'écrit que si la clé est absente, puis rend la valeur retenue : deux appels simultanés obtiennent les mêmes clés.
create or replace function public.config_initialiser(p_cle text, p_valeur text) returns text language plpgsql security definer set search_path = '' as $$
begin insert into prive.config values (p_cle, p_valeur) on conflict (cle) do nothing; return (select valeur from prive.config where cle = p_cle); end $$;
revoke all on function public.config_lire(text), public.config_initialiser(text, text) from public, anon, authenticated;
grant execute on function public.config_lire(text), public.config_initialiser(text, text) to service_role;

-- Application privée : un seul compte, et seulement l'adresse de la propriétaire (prive.config, clé « proprietaire_email »),
-- même si les inscriptions publiques restent ouvertes dans les réglages.
create or replace function public.compte_unique() returns trigger language plpgsql security definer set search_path = '' as $$
declare attendu text := (select valeur from prive.config where cle = 'proprietaire_email');
begin
  perform pg_advisory_xact_lock(815001);
  if exists (select 1 from auth.users) then raise exception 'Dear Me est une application privée : le compte existe déjà.'; end if;
  if attendu is not null and lower(new.email) is distinct from lower(attendu) then raise exception 'Dear Me est une application privée.'; end if;
  return new;
end $$;
revoke all on function public.compte_unique() from public, anon, authenticated;
create trigger compte_unique before insert on auth.users for each row execute function public.compte_unique();
