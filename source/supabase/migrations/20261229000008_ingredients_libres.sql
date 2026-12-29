-- Ingrédients d'une recette personnelle en texte libre (facultatif). null : ancienne recette, liste structurée.
alter table public.recipes add column ingredients_text text check (length(ingredients_text) <= 4000);
