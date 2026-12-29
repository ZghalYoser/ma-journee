-- Lien d'origine d'une recette personnelle (Instagram, YouTube, TikTok…).
alter table public.recipes add column link text not null default '' check (length(link) <= 600);
