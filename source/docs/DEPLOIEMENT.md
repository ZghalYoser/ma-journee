# Mettre Dear Me en ligne

Projet Supabase : `djrqwqqjjiwmjqoinudm` (« dear-me », Paris, offre gratuite).

## 1. Base
Exécuter dans l'ordre les fichiers de `supabase/migrations` (éditeur SQL, ou `supabase db push`). Puis réserver l'app à une adresse :

```sql
insert into prive.config values ('proprietaire_email', 'ton-adresse') on conflict (cle) do update set valeur = excluded.valeur;
```

## 2. Fonctions
```bash
supabase functions deploy weather --project-ref djrqwqqjjiwmjqoinudm
supabase functions deploy send-reminders --no-verify-jwt --project-ref djrqwqqjjiwmjqoinudm
```
`send-reminders` vérifie elle-même son appelant. Les clés push et le secret du planificateur sont créés automatiquement dans `prive.config` : rien à copier.

## 3. Rappels
Exécuter `supabase/cron.sql` en remplaçant `<REF>`.

## 4. Compte et adresses (tableau de bord Supabase)
1. Authentication, Users, Add user : adresse et mot de passe, cocher « Auto confirm ».
2. Authentication, URL Configuration : mettre l'adresse finale de l'app (avec le `/` final) dans Site URL **et** Redirect URLs.
3. Authentication, Sign In / Providers : désactiver « Allow new users to sign up ». La base refuse déjà tout second compte.

## 5. Hébergement
Le dépôt `ma-journee` est servi par GitHub Pages depuis `main` : https://zghalyoser.github.io/ma-journee/
La racine du dépôt contient le site construit, `source/` contient le code. Pour publier une nouvelle version : `bash scripts/publier.sh /chemin/du/clone`, puis commit et push. `.env.production` contient seulement l'adresse du projet et sa clé **publiable**, prévues pour être visibles : la protection vient des règles d'accès de la base.

## 6. Sur l'iPhone
Ouvrir l'adresse dans **Safari**, Partager, « Sur l'écran d'accueil ». Ouvrir Dear Me depuis l'icône, se connecter, puis Mon profil, Notifications, Activer (iOS 16.4 ou plus récent).

## Limites de l'offre gratuite
- Un projet Supabase gratuit peut être mis en pause après une période sans activité ; il se relance depuis le tableau de bord.
- L'envoi d'e-mails intégré est très limité en nombre. Il suffit pour « Mot de passe oublié ».
- Pas de sauvegarde automatique : utiliser Confidentialité, Exporter mes données.
