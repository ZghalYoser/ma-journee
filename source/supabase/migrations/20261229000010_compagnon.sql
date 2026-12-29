-- Le petit compagnon : nom choisi, présentations déjà vues, masqué ou non.
alter table public.settings add column compagnon jsonb not null default '{}';
