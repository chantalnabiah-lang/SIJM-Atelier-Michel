# SIJM · Copilote commercial des Ateliers Michel

Création d’un agent de devis pour la menuiserie RGE du Lion-d’Angers. L’équipe cherche à réduire les 75 minutes de préparation annoncées, notamment la recherche catalogue et l’estimation de la pose. Aucune réduction de durée n’a été démontrée. Données et justificatifs fictifs, usage pédagogique uniquement.

## Démarrage local

Utiliser Node.js 24 et npm. Sur un nouveau clone de la branche `test/recette-finale`, lancer à la racine

```bash
ONNXRUNTIME_NODE_INSTALL_CUDA=skip npm ci
npm run voice
npm run demo
npm run build
npm start
```

La commande demo crée une seule fois un fichier privé `.env.local` et refuse de le remplacer. Si le fichier existe, sauter cette commande. Dans le navigateur local, ouvrir le port 3000. Sélectionner Anaïs (DEMO_ANAIS), Nicolas (DEMO_NICOLAS) ou Bruno (DEMO_BRUNO). Lire uniquement le mot de passe correspondant dans ce fichier avec un éditeur privé. Ne jamais partager le fichier. Utiliser uniquement des données fictives. Pour travailler avec rechargement à chaud, lancer `npm run dev` à la place du build et du démarrage.

## Architecture

```mermaid
flowchart LR
  UI[Next.js App Router et React] --> API[Routes serveur]
  API --> Auth[Session signée et Auth Supabase ou locale]
  API --> DB[(SQLite local ou Supabase UE)]
  API --> Stock[Pièces privées]
  API --> IA[Filtrage et Zod puis démo ou Gemini]
  API --> Calcul[Chiffrage TypeScript]
  Calcul --> Pro[Catalogue ProDevis simulé]
  API --> PDF[React PDF]
  Cron[Vercel Cron] --> Jobs[Jobs authentifiés]
  Jobs --> DB
```

Le parcours mène du relevé à la simulation d’envoi après validation humaine. Les dossiers, appels, versions, PDF, exports, relances et statistiques partagent un espace fictif. Le site et les services tiers ne sont pas provisionnés par le dépôt.

## Contrôles

```bash
node check-secrets.mjs
npm run lint
npm run typecheck
npm test
npm run dbtest
npm run build
npx playwright install chromium
npm run e2e
```

Installer également pdftotext (paquet poppler-utils) pour la vérification des documents. La suite Chromium utilise le port 3222 et une base temporaire. Sur Linux, Chromium système est utilisé s’il existe. La CI installe ses dépendances. Les résultats et les cas non exercés figurent dans [la recette](docs/recette-fonctionnelle.md).

## Dossier de livraison

- [Guide de démonstration](docs/guide-demonstration.md)
- [Architecture et services](docs/architecture.md)
- [Répartition et 40 tickets](docs/repartition-taches.md)
- [Calculs et écarts](docs/regles-metier.md)
- [Confidentialité et IA](docs/securite-rgpd.md)
- [Déploiement](docs/deploiement.md)
- [Limites et hypothèses](docs/limites-et-hypotheses.md)

Travail réalisé avec OpenAI Codex sous le compte Git autorisé. Le [prototype d’Ines](https://github.com/ineslmdi-dotcom/ateliers-michel) a servi de référence initiale. Les formules du document « Prompt Codex — Copilote commercial des Ateliers Michel » reçu ensuite priment. Les jetons et coûts Gemini ne sont pas mesurés en démo. Les tarifs illustratifs, justificatifs et textes contractuels doivent être revus avant tout usage réel.

## Transcription et devis illustrés

Pour le traitement vocal local, utiliser Python 3.12 avec venv et pip. La commande `npm run voice` installe Whisper et ses poids dans .voix. Elle nécessite Internet à l’installation. Elle peut être omise pour utiliser le moteur du navigateur, sous réserve d’accès aux fichiers du modèle. La recette automatisée du MP3 exige le moteur local.

Depuis le relevé, enregistrer ou importer un mémo de cinq minutes maximum, relire et corriger le texte avant de l’ajouter. Vérifier systématiquement les chiffres. Sur chaque ouvrage, choisir une photo du dossier ou importer un JPEG ou PNG. Vérifier le résultat dans le PDF avant de valider l’envoi simulé. Le devis reste téléchargeable dans le dossier. Voir [le guide](docs/guide-demonstration.md).

## Projet Supabase partagé

Pour une première installation, consulter [la procédure](docs/deploiement.md). Le schéma dédié est `ateliers_michel`. Le script unique se génère avec `node supabase/installation.mjs > installation.sql` sous Node 24. Le mode de démonstration local reste indépendant.

Voir la [matrice de recette des 36 tickets SIJM](docs/sijm-36.md) pour les limites de la démonstration et la mise à jour des droits.
