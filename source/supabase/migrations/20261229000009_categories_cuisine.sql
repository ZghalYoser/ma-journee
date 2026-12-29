-- Catégorie choisie (Pâtes, Couscous…). Vide : elle est déduite du nom.
alter table public.inspirations add column category text not null default '' check (length(category) <= 40);
alter table public.recipes add column category text not null default '' check (length(category) <= 40);
