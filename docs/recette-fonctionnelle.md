# Recette fonctionnelle

## Matrice de livraison

| Domaine | État | Preuve ou réserve |
|---|---|---|
| Dépôt et tickets | Déjà opérationnel | 40 tickets et PR 41 |
| Accès locaux et rôles | Déjà opérationnel | Tests de mot de passe, lecture, écriture et délégation |
| Calculs obligatoires | Déjà opérationnel | 13 cas du §5 |
| PDF et envoi simulé | Déjà opérationnel | Génération réelle et clic de validation sur Gaudin, texte et pagination contrôlés |
| IA et pièces jointes | À compléter | Dépôt privé, transcription locale et photos par ouvrage testés. Lecture automatique de croquis absente |
| Catalogue et ProDevis | À compléter | Recherche et exports locaux, API officielle indisponible |
| Relances, agenda, BI | À compléter | Jobs idempotents, suivi interne et indicateurs partiels |
| Horaires estivaux des crons | À corriger | Déclenchement UTC fixe |
| Gmail | À développer | Parcours alternatif manuel |
| Supabase hébergé et Vercel | Bloqué par une dépendance externe | Accès et projets non configurés |

## Vérifications locales sur Node 24

- Analyse ESLint, TypeScript strict, contrôle des secrets et compilation de production réussis.
- Vitest, 34 réussites. Les 13 exemples obligatoires, ventilation, dimension inférieure, export, quatre relevés, injection et divergence, les six jobs, date d’effet et alternatives.
- PostgreSQL PGlite, script réussi avec rôles et schémas Auth et Storage simulés. Migrations, double seed, changement daté et lecture des deux dossiers. Anaïs et Nicolas modifient une ligne chacun. La délégation temporaire donne accès aux deux, son expiration rend le droit initial. Bruno modifie les deux.
- Playwright, 11 réussites. Gaudin 1440 et 375 px dans Chromium, rôles, cron, sur-mesure et v2, pièces privées et mots de passe, TVA et preuve d’aperçu. Import MP3 et correction, image dans le PDF et conservation après envoi, absences et classement par rôle, relecture des appels et rapprochement du CA signé.
- Les tests ne valident pas la conformité juridique, les accès distants, l’installation mobile réelle, l’intégralité des écrans ni le rendu dans Safari ou Firefox. Pas de test désactivé.

Consulter l’onglet Actions sur la révision à livrer. Une CI antérieure ne valide pas les commits suivants.

## Vérification des priorités complémentaires

| Fonction | Preuve | Reste à vérifier ou réaliser |
|---|---|---|
| Gemini | Test HTTP 429 simulé et contrôle des requêtes filtrées | Clé serveur et appel réel. Le fournisseur vérifie uniquement les lignes explicites |
| Médias | Transcription locale du MP3, correction, photo dans le PDF | Reconnaissance automatique des photos et croquis, micro sur appareil réel |
| Trajet | Conversion des réponses OpenRouteService simulées | Tester avec clé et adresses de démonstration |
| Alternatives | Comparaison entre fournisseurs et ordre par famille | Compositions techniques, équivalences et journal des écarts |
| Absences | Contrôle d’un rendez-vous, délégation et expiration | Administration dynamique des rôles et traitement des rendez-vous préexistants |
| Indicateurs | Rapprochement du CA signé, séries mensuelles, CA par commercial | Taux de passage entre toutes les étapes |
| Automatisations | Six traitements idempotents en local | Déclenchements sur hébergement et changements d’heure |
| Documents | PDF avec photo, garanties, médiateur, formulaire, attestation TVA et accord | Mentions fictives à remplacer et faire valider avant usage réel |
