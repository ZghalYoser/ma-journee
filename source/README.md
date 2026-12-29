# Dear Me

PWA personnelle en français, privée, installable sur iPhone depuis Safari.

| Couche | Choix | Coût |
| --- | --- | --- |
| Interface | React 19, TypeScript, Vite. CSS maison, sans bibliothèque de composants | 0 € |
| Base, connexion, photos | Supabase, région Paris : PostgreSQL, Auth, Storage privé | 0 € (offre gratuite) |
| Rappels et météo | Fonctions Edge + `pg_cron`, Web Push, Open-Meteo | 0 € |
| Hébergement HTTPS | GitHub Pages (dépôt public) | 0 € |
| Lecture du planning | Tesseract, exécuté sur le téléphone | 0 € |

Aucune IA payante, aucun traceur, aucun service activé avec facturation.

## Organisation

- `supabase/functions/_shared` : planning, sommeil et rappels. **Le même code** tourne dans l'app et sur le serveur.
- `src/lib/store.ts` : données, file d'attente hors connexion, photos, push. `src/lib/domain.ts` : règles de l'app.
- `src/data` : recettes, exercices, idées, douaas. `src/screens` : écrans. `src/ui` : composants, icônes, figure animée.
- `supabase/migrations` : schéma, sécurité, espace photo, configuration serveur.
- `public/img` : visuels provisoires (voir `docs/VISUELS.md`).

## Commandes

```bash
npm install
npm run dev            # développement (créer .env.local avec les deux variables de .env.production)
npm test               # 22 tests unitaires
npm run build          # production, dans dist/
VITE_DEMO=1 npm run build   # aperçu sans serveur
```

Mise en ligne : `docs/DEPLOIEMENT.md`. Tests et limites : `docs/TESTS.md`.
