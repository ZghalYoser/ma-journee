# Tests

- `npm test` : 22 tests unitaires (planning, sommeil, changement d'heure, rappels, cuisine, douaas). Résultat : 22 réussis.
- Parcours : `docs/resultats-parcours.md`. 34 parcours dans Chromium, émulation iPhone, 375 et 390 px, contre un vrai PostgreSQL 16, GoTrue 2.170 et PostgREST 12.2, avec les fonctions exécutées par Deno. Résultat : 33 réussis.

Rejouer : placer les binaires `postgrest` et `auth/gotrue` dans `$STACK`, puis `bash scripts/stack.sh`, `DENO=… bash scripts/functions-local.sh`, construire avec `VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_KEY=anon-test npx vite build`, et `NODE_TLS_REJECT_UNAUTHORIZED=0 npm run test:e2e`.

## Non testé, ou seulement simulé
- **iPhone réel et Safari** : ajout à l'écran d'accueil, réception d'une notification Apple, voix française, VoiceOver.
- **Notification** : chiffrement et signature vérifiés sur un serveur de réception local, pas chez Apple.
- **Météo** : testée avec des réponses au format Open-Meteo, le service réel n'étant pas joignable depuis l'environnement de test.
- **Photos** : règles d'accès installées dans Supabase ; l'envoi a été testé avec un stockage imité.
- **Lecture du planning** : testée sur un tableau généré, pas sur ton planning réel.
- **Vidéos YouTube** : quatre liens publics et intégrables au 29/12/2026 ; lecture dans l'app non vérifiée.
- **Mouvements** : exercices classiques et consignes de sécurité usuelles, non relus par un professionnel. Les gestes du visage et du cou ne prétendent pas réduire un double menton.
