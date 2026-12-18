# SIJM · Copilote commercial des Ateliers Michel

Le copilote accompagne les commerciaux des Ateliers Michel du premier rendez-vous à la signature du devis. Il regroupe les relevés de chantier, les références catalogue, le chiffrage et le suivi des réponses fournisseurs. Le commercial garde la décision sur les dimensions, les prix et chaque envoi.

La préparation d’un devis prend environ 75 minutes selon l’équipe. Le tableau de bord permet de comparer cette référence aux durées enregistrées. Aucun gain de temps n’est garanti.

## Interface V9 et nouveautés

La maquette SIJM-Frontend-V9 fournie par l’équipe contient une application HTML autonome. Le projet reprend son portail, la navigation, la fenêtre dessinée, les filtres et les indicateurs de Ma journée avec les dossiers chargés par le serveur. Le logo vectoriel, DM Sans et la licence se trouvent dans `public/`. Le code de connexion temporaire de la maquette n’est pas utilisé.

- **Recherche** — Utiliser Ctrl K sur ordinateur pour rechercher un nom, une adresse ou un numéro de devis. Sur téléphone, toucher la loupe.
- **Agenda** — Ouvrir un dossier pour modifier une visite ou l’annuler. L’export ICS conserve un identifiant par dossier et une séquence de révision. L’heure de Paris est convertie en UTC. Seul le numéro de dossier identifie le client. Le calendrier externe peut traiter une nouvelle importation comme un doublon. Vérifier les changements dans ce calendrier.
- **Contrôle** — Une fabrication sur mesure exige une vérification explicite de faisabilité, même si le fournisseur a indiqué un prix. Un produit impossible doit être remplacé. Les seuils de fabrication propres aux usines restent à obtenir. Le prix indicatif ne lève aucun blocage technique.
- **Fournisseurs** — Bruno peut déplacer les fournisseurs par glisser-déposer ou avec les flèches. L’historique conserve les classements par famille. Pour les devis émis depuis la V9, la préférence est enregistrée à l’émission. Les versions antérieures sont évaluées selon le classement initial. L’accord Millet expiré le 30 juin 2026 déclenche un avertissement.
- **Budget** — Sous Performances, ouvrir le calculateur pour 22 devis mensuels. Renseigner une date et les tarifs applicables. Les 75 minutes de référence et les 5 minutes visées sont distinctes de la moyenne des sessions chronométrées. Les montants saisis dans le calculateur ne sont pas sauvegardés.

### Lecture des mesures

Une ligne comme `2 x PVC-FEN-CONF-04 : 1,25 m sur 120 cm` donne deux ouvrages de 1 250 × 1 200 mm. Les quantités, références et unités manquantes doivent être complétées manuellement. Un fournisseur de texte reçoit les lignes chiffrées filtrées, sans le texte libre. Les prix proviennent du moteur TypeScript.

La lecture des photos et croquis annotés nécessite `GEMINI_API_KEY` et `GEMINI_VISION_ENABLED=true`. Elle reste désactivée par défaut. Dans les pièces jointes, choisir **Lire les cotes avec Gemini**. Avant de confirmer, masquer toute information personnelle. Le serveur réencode l’image sans métadonnées, mais les informations visibles dans les pixels sont transmises à Google. Une cote illisible ou une référence absente du catalogue requiert une saisie manuelle. Si une ligne déjà structurée porte la même référence avec des valeurs différentes, le commercial doit arbitrer. Une transcription libre doit être relue et normalisée au préalable.

La table `appels_ia` conserve le type de tâche, la durée et les nombres de jetons fournis par le service. Un compteur absent reste nul au sens SQL. Les notes, images et réponses ne figurent pas dans ces métriques. Une absence de droits sur la table produit un avertissement serveur sans bloquer le devis.

### Informations de l’entreprise et PDF

Renseigner uniquement les mentions vérifiées dans les variables serveur de [.env.example](.env.example). `MICHEL_SIRET` attend 14 chiffres. `MICHEL_RGE` reçoit le numéro de qualification. `MICHEL_CONTACT` contient les coordonnées publiques. `MICHEL_ASSURANCE` précise l’assureur, la police et la couverture. `MICHEL_MEDIATEUR` contient les coordonnées et le site du médiateur. Les valeurs sont figées dans les nouveaux devis. Toute modification après prévisualisation nécessite une nouvelle validation. Une mention non renseignée apparaît comme telle.

## Prise en main

| Profil | Point de départ | Opérations |
|---|---|---|
| Anaïs | Ma journée → Gaudin | Saisir un relevé, joindre des photos et préparer un devis standard |
| Nicolas | Dossiers → Pasquier | Contrôler une cote hors catalogue et suivre le retour du fournisseur |
| Bruno | Performances et Paramètres | Examiner les signatures, les écarts absorbés, les affectations et les tarifs datés |

Les commerciaux voient leurs dossiers et ceux qui leur sont confiés pendant la période de délégation. Bruno accède à l’ensemble du portefeuille. Une délégation expirée ne donne plus accès aux pièces ni aux PDF.

### Préparer un devis en six étapes

1. **Relevé** — Ouvrir le dossier et saisir une ligne par ouvrage. Par exemple, `2 PVC-FEN-CONF-04 1250x1200 mm` désigne deux fenêtres de 1 250 mm de largeur sur 1 200 mm de hauteur. Relire toute transcription avant de l’ajouter.
2. **Ouvrages** — Vérifier les références, les quantités, les dimensions et la TVA de chaque ligne. Choisir la photo à intégrer au devis. Les croquis joints restent à interpréter par le commercial.
3. **Chantier** — Indiquer la pose, l’accès, les moyens de manutention, l’effectif et le trajet aller. Laisser le nombre de véhicules vide pour conserver le calcul automatique.
4. **Options** — Préciser le vitrage ou la motorisation. Une option exige un prix HT explicite. Saisir zéro si le prix est déjà compris.
5. **Contrôle** — Résoudre les alertes et vérifier le détail des montants. Vérifier les conditions du taux réduit avec le client. Les remises d’achat restent internes.
6. **Aperçu et validation** — Contrôler les illustrations, les montants, les mentions et l’adresse du client. L’envoi simulé archive une version après accord explicite. Il ne distribue aucun courriel.

Le PDF comprend le détail par poste, le récapitulatif financier puis l’acceptation et la rétractation. Les devis longs peuvent occuper davantage de pages. Avant toute contractualisation, compléter et faire vérifier le SIRET, les coordonnées, l’assurance, les qualifications, la médiation et les conditions de vente.

### Réponses fournisseurs et révision

Dans **Prix fournisseurs**, ouvrir un dossier et saisir les prix unitaires HT déjà reçus. Laisser les autres champs vides. Les lignes confirmées sortent de la liste des attentes. Le journal conserve la référence, le fournisseur et le montant. Si un collègue a modifié les lignes, recharger le dossier avant de saisir la réponse.

| Événement | Suite donnée |
|---|---|
| Signature avant réception de tous les prix | La commande reste bloquée. Le dossier est signalé dans Ma journée. |
| Prix en baisse ou inchangé | Le montant proposé au client est maintenu. |
| Hausse de 5 % TTC ou moins **et** de 150 € HT ou moins | L’écart est absorbé avec les paramètres initiaux. |
| Un seul des deux plafonds est dépassé | Une révision apparaît dans Ma journée. Le commercial doit approuver la nouvelle version. |

Le calcul de révision utilise les paramètres du devis envoyé. La version précédente est conservée. Une réponse partielle ne déclenche aucun recalcul définitif.

## Démarrage local

Utiliser Node.js 24 et npm. Depuis la racine du projet, exécuter les commandes suivantes

```bash
ONNXRUNTIME_NODE_INSTALL_CUDA=skip npm ci
npm run voice
npm run demo
npm run build
npm start
```

La commande demo crée une seule fois un fichier privé `.env.local` et refuse de le remplacer. Si le fichier existe, sauter cette commande. Dans le navigateur local, ouvrir le port 3000. Sélectionner Anaïs (DEMO_ANAIS), Nicolas (DEMO_NICOLAS) ou Bruno (DEMO_BRUNO). Lire uniquement le mot de passe correspondant dans ce fichier avec un éditeur privé. Ne jamais partager le fichier. Ne pas utiliser de données personnelles dans cet espace partagé. Pour travailler avec rechargement à chaud, lancer `npm run dev` à la place du build et du démarrage.

## Configuration et exploitation

Consulter [le modèle de variables](.env.example). En local, les valeurs privées restent dans `.env.local`. Sur Vercel, les enregistrer dans les paramètres du projet pour l’environnement voulu puis redéployer. Ne jamais utiliser le préfixe `NEXT_PUBLIC_` pour les secrets.

| Fonction | Variables serveur | Points de contrôle |
|---|---|---|
| Sessions | `SESSION_SECRET` | Au moins 32 caractères. Une rotation invalide les sessions. |
| Accès partagé sans comptes Supabase Auth | `DEMO_MODE=true`, `DEMO_ACCESS_CODE` | Code distinct de 16 caractères minimum. Toute personne qui le connaît peut sélectionner Bruno. Réserver cet accès aux participants autorisés. |
| Persistance hébergée | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Les deux valeurs sont nécessaires sur Vercel. Le serveur utilise le schéma dédié et le bucket privé. |
| Structuration | `GROQ_API_KEY` ou `GEMINI_API_KEY` | Groq a priorité. Sans clé ou en cas de réponse divergente, la lecture locale des lignes reste disponible. |
| Transcription externe | `GROQ_AUDIO_ENABLED=true`, `GROQ_API_KEY` | Une confirmation est requise avant de transmettre le son. Ne pas enregistrer de tiers sans autorisation. |
| Itinéraire | `ORS_API_KEY` | Vérifier les adresses avant transmission. À défaut, renseigner kilomètres et minutes manuellement. |
| Tâches planifiées | `CRON_SECRET` | Les routes GET sous `/api/jobs/` attendent une autorisation Bearer. Les horaires de [vercel.json](vercel.json) sont en UTC. |

La préparation du jour, les relances, les expirations, le suivi des prix, la revue des paramètres et le contrôle des erreurs sont des traitements internes. Vérifier les journaux Vercel après déploiement. Gmail, Google Agenda, n8n et l’API ELCIA ne sont pas connectés. Les exports JSON et CSV passent par le connecteur ProDevis simulé.

### Résoudre les problèmes courants

- **Erreur 404 à la racine** — Vérifier que la branche déployée contient `src/app/page.tsx`, que Vercel utilise le répertoire contenant `package.json` et que le framework sélectionné est Next.js. Vérifier le domaine du dernier déploiement de production.
- **Connexion refusée** — Vérifier le mode d’accès, la présence du secret de session et le code correspondant. Pour un accès partagé hébergé, appliquer aussi [le script dédié](supabase/demo.sql) après les migrations.
- **Micro indisponible** — Autoriser le micro sur HTTPS ou localhost, ou importer un fichier audio. Relire les cotes, même si la transcription semble exacte.
- **Dossier invisible** — Vérifier le propriétaire et les dates de délégation avec Bruno. Ne pas élargir les règles de lecture pour résoudre un problème d’affectation.
- **Nouvelle session de recette** — En local sans Supabase, choisir un chemin inédit pour `DB_FILE` avant de démarrer. Conserver la base précédente pour retrouver les dossiers existants.

## Architecture

```mermaid
flowchart LR
  UI[Next.js App Router et React] --> API[Routes serveur]
  API --> Auth[Session signée et Auth Supabase ou locale]
  API --> DB[(SQLite local ou Supabase UE)]
  API --> Stock[Pièces privées]
  API --> IA[Validation Zod et extraction locale, Groq ou Gemini]
  API --> Calcul[Chiffrage TypeScript]
  Calcul --> Pro[Catalogue ProDevis simulé]
  API --> PDF[React PDF]
  Cron[Vercel Cron] --> Jobs[Jobs authentifiés]
  Jobs --> DB
```

Le parcours mène du relevé à la simulation d’envoi après validation humaine. Les dossiers, appels, versions, PDF, exports, relances et statistiques partagent le même état applicatif. Le site et les services tiers ne sont pas provisionnés par le dépôt.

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
- [Répartition initiale des responsabilités](docs/repartition-taches.md)
- [Calculs et écarts](docs/regles-metier.md)
- [Confidentialité et IA](docs/securite-rgpd.md)
- [Déploiement](docs/deploiement.md)
- [Limites et hypothèses](docs/limites-et-hypotheses.md)

Travail réalisé avec OpenAI Codex sous le compte Git autorisé. Le [prototype d’Ines](https://github.com/ineslmdi-dotcom/ateliers-michel) a servi de référence initiale. Les formules du document « Prompt Codex — Copilote commercial des Ateliers Michel » reçu ensuite priment. Les coûts réels nécessitent les tarifs du contrat et les compteurs du fournisseur. Les tarifs, justificatifs et textes contractuels doivent être revus avant tout usage réel.

## Transcription et devis illustrés

Pour le traitement vocal local, utiliser Python 3.12 avec venv et pip. La commande `npm run voice` installe Whisper et ses poids dans .voix. Elle nécessite Internet à l’installation. Elle peut être omise pour utiliser le moteur du navigateur, sous réserve d’accès aux fichiers du modèle. La recette automatisée du MP3 exige le moteur local.

Depuis le relevé, enregistrer ou importer un mémo de cinq minutes maximum, relire et corriger le texte avant de l’ajouter. Vérifier systématiquement les chiffres. Sur chaque ouvrage, choisir une photo du dossier ou importer un JPEG ou PNG. Vérifier le résultat dans le PDF avant de valider l’envoi simulé. Le devis reste téléchargeable dans le dossier. Voir [le guide](docs/guide-demonstration.md).

## Projet Supabase partagé

Pour une première installation, consulter [la procédure](docs/deploiement.md). Le schéma dédié est `ateliers_michel`. Le script unique se génère avec `node supabase/installation.mjs > installation.sql` sous Node 24. Le mode de démonstration local reste indépendant.

Voir la [matrice de recette des 36 tickets SIJM](docs/sijm-36.md) pour les limites de la démonstration et la mise à jour des droits.

### Vérifier Groq et Supabase sur Vercel

Avec Bruno, ouvrir **Paramètres → Tester Groq et Supabase** sur le déploiement à contrôler. Les variables de prévisualisation et de production peuvent différer. Le contrôle utilise une ligne technique fixe, consomme une requête texte Groq et ne consulte que les identifiants de la table d’état active et les métadonnées du bucket. Une tentative par minute et par instance serveur. « SQLite local » indique que la base distante n’est pas utilisée. Un succès ne valide ni la transcription audio, ni les droits RLS des utilisateurs, ni l’écriture de fichiers. Si l’accueil ne charge pas, vérifier la configuration serveur dans Vercel avant de réessayer.

### Relire un mémo ou un croquis

Après transcription, contrôler le texte avant de l’ajouter. Exemple de ligne reconnue avec une référence catalogue exacte, « Deux KL-FEN-ALU-01, largeur 120 centimètres, hauteur 115 centimètres ». Les nombres de un à dix sont acceptés en lettres pour la quantité. Les cotes doivent être en chiffres et l’unité finale est obligatoire. Une ligne incomplète reste en commentaire. La lecture d’images avec Gemini demande un consentement et signale les champs manquants. Aucun résultat visuel ne rejoint automatiquement le devis.

La session dure huit heures par défaut. Sur un appareil personnel, cocher « Se souvenir de moi pendant 7 jours » au moment de la connexion pour la prolonger. Se déconnecter après usage sur un appareil partagé.
