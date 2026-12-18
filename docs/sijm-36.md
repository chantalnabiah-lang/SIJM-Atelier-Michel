# Recette SIJM des Ateliers Michel

Cette matrice suit les 36 tickets transmis. « Démo locale » désigne le périmètre disponible avec des données fictives. Aucun statut ne vaut validation du jury ou clôture GitHub.

| Ticket | Exigence | État, preuve et suite |
|---|---|---|
| SIJM-01 | Délimiter le MVP et inventorier l’existant | Partiel — Inventaire ci-dessous. Validation des six membres à recueillir. |
| SIJM-02 | Reprendre la maquette dans Next.js et TypeScript | Partiel — Next.js et parcours dans src/app/wizard.tsx. Logo de la présentation intégré. Maquette distante inaccessible depuis le cloud, conformité visuelle à comparer. |
| SIJM-03 | Créer le schéma PostgreSQL et les migrations Supabase | Partiel — Migrations et seed testés dans tests/database.mjs. L’application utilise encore le document partagé de démonstration. |
| SIJM-04 | Cartographier et isoler les 46 nœuds n8n | Bloqué — Export original des 46 nœuds n8n absent. Aucun scénario n8n certifié. |
| SIJM-05 | Construire le catalogue fictif et les cas de référence | Partiel — Catalogue et scénarios dans pricing et model. Trois jeux complets de pièces terrain à constituer. |
| SIJM-06 | Définir les règles de protection des données de chantier | Partiel — Voir securite-rgpd.md. Purge complète des sauvegardes à valider avec les hébergeurs. |
| SIJM-07 | Sécuriser les comptes et les médias avec RLS | Partiel — Filtrage serveur des dossiers, PDF et médias et politiques SQL. Authentification pédagogique, essai distant à faire. |
| SIJM-08 | Créer le connecteur ProDevis simulé | Démo locale — SimulatedProDevis contrôle import, doublons, recherche et versions. Aucune connexion ELCIA. |
| SIJM-09 | Relier les contacts, dossiers et propriétaires aux données persistantes | Partiel — Création, contrôle des doublons et attribution dans api/desk. Historique multi-chantiers à confirmer. |
| SIJM-10 | Ouvrir un relevé depuis une visite ou un appel | Partiel — Relevé et sauvegarde des notes, reprise du brouillon dans wizard. Vérifier tous les points d’entrée. |
| SIJM-11 | Capturer les mémos vocaux, photos et croquis | Partiel — Lecture, vignettes et enregistrement dans media. Limite de cinq minutes et plafond de taille indépendant. Téléphones physiques à tester. |
| SIJM-12 | Extraire les cotes et transcrire les mémos avec Gemini | Partiel — Structuration contrôlée, transcription locale et Groq facultatif. Analyse autonome des croquis et photos non validée. Aucun appel réel Gemini vérifié. |
| SIJM-13 | Versionner les constantes de chiffrage | Démo locale — Historique des paramètres et instantanés dans model et desk. |
| SIJM-14 | Calculer pose, dépose et durée du chantier | Démo locale — Tests de pose, dépose, 466,40 € HT et plafond dans unit.test.ts. |
| SIJM-15 | Calculer les trajets et la restauration | Partiel — Calcul, correction des véhicules et saisie manuelle. ORS testé avec réponses simulées. |
| SIJM-16 | Dissocier prix catalogue et préférences fournisseurs | Partiel — Deux fenêtres à 870 € HT, préférences séparées. Vérifier les accords datés réels. |
| SIJM-17 | Calculer l’habillage et détecter le sur-mesure | Démo locale — Périmètre, temps et seuil de 120 mm dans unit.test.ts. |
| SIJM-18 | Établir la grille de contrôle TVA par ligne | Partiel — Contrôles par ligne et attestation conditionnelle. Critères fiscaux à confirmer. |
| SIJM-19 | Unifier les calculs HT, TVA et TTC | Démo locale — Répartition des frais, option à prix explicite et surcharge testées dans unit.test.ts. |
| SIJM-20 | Faire valider la fiche de contrôle par le commercial | Démo locale — Approbation liée au dossier, à la visite et aux entrées du devis dans approval.ts. |
| SIJM-21 | Gérer les confirmations fournisseur et les versions | Démo locale — Réponses partielles de deux fournisseurs sur brouillon et devis envoyé, refus de modification concurrente et v2 testés. Commande bloquée avant résolution. |
| SIJM-22 | Générer le devis PDF A4 et son aperçu | Partiel — Générateur A4 commun dans document.tsx. Acceptation et rétractation présentes. Coordonnées, assurance, certifications, acompte et conditions fictifs à valider. |
| SIJM-23 | Envoyer le devis validé par Gmail via n8n | Bloqué — Envoi simulé journalisé. Aucune livraison Gmail ni identification de message réel. |
| SIJM-24 | Compléter le compte rendu d’appel | Démo locale — Issues d’appel, note et rappel dans home et desk. |
| SIJM-25 | Automatiser les échéances et l’expiration | Démo locale — Expiration à J+30, rappel manuel et protection contre les doublons dans model. |
| SIJM-26 | Envoyer le brief quotidien et suivre les réponses fournisseurs | Partiel — Tâches locales. Distribution réelle du brief et lecture des réponses à connecter. |
| SIJM-27 | Déléguer des contacts pendant une absence | Partiel — Dates de délégation et transfert contrôlés. Réception effective des rappels externes à tester. |
| SIJM-28 | Synchroniser les visites avec Google Agenda | Bloqué — Agenda interne utilisable. Synchronisation Google et reprise après erreur absentes. |
| SIJM-29 | Comparer les fournisseurs et leurs alternatives | Partiel — Préférences par famille et alternatives catalogue. Composition multi-produits à confirmer. |
| SIJM-30 | Afficher les indicateurs réels du portefeuille | Démo locale — Indicateurs et filtre commercial dans reports. CA rapproché des dossiers dans desk.spec.ts. |
| SIJM-31 | Reprendre les écarts de l’audit UX et tester sur mobile | Partiel — Tests Chromium à 375 et 1 440 px. Audit UX complet et essais iPhone et Android à réaliser. |
| SIJM-32 | Automatiser la recette des règles de calcul avec le référent technique | Partiel — Bornes et comparaison du PDF dans tests. Recette avec le référent technique à obtenir. |
| SIJM-33 | Valider le parcours complet avec les trois profils | Partiel — Trois profils testés. Révision automatisée sous Anaïs, recette nominative complète à rejouer. |
| SIJM-34 | Chiffrer les coûts et le gain de temps | Partiel — 75 minutes déclarées et 5 minutes annoncées ne sont pas des mesures. Coûts à renseigner ci-dessous. |
| SIJM-35 | Préparer le déploiement et la reprise du projet | Partiel — Build local, migrations et guide disponibles. Vercel, restauration hébergée et n8n à valider. |
| SIJM-36 | Préparer le kit jury et la démonstration de secours | Partiel — Guide de sept minutes et devis de secours. Rejeu par un autre membre à organiser. |

## Arbitrages pour le devis

Le document Marine Dupont sert de modèle graphique. Les montants sont recalculés. Le taux de base est 53 € HT/h contre 55 € dans le modèle. Deux fenêtres PVC coûtent 870 € contre 869,98 € dans le modèle. La surcharge de 3,5 % sur 1 573,78 € et 539 € vaut 73,95 € après arrondi. Le scénario Dupont du jeu initial utilise une autre composition. Les pages de détail se prolongent si les lignes ne tiennent pas sur une page. Les numéros incluent le dossier pour limiter les collisions.

## Installation existante

Pour une base conforme aux migrations précédentes, sauvegarder le schéma ateliers_michel puis appliquer uniquement supabase/migrations/202612180001_portefeuilles.sql. Ne pas rejouer le script de première installation. Vérifier les droits sur une copie avant mise en production. Une restauration doit aussi rétablir les objets privés et la version de l’application correspondant au schéma.

## Budget à 22 devis par mois

Additionner les abonnements mensuels, l’hébergement et le stockage facturé, puis 22 fois le coût moyen des appels IA, minutes audio et recherches cartographiques par devis. Déduire uniquement les quotas gratuits réellement disponibles. Aucun tarif daté ni facture fourni. Aucun gain mesuré sur des utilisateurs réels. Les chronomètres des tests ne mesurent pas le temps de travail commercial.

## Démonstration de secours

Suivre guide-demonstration.md. Hors connexion, présenter les captures de Ma journée puis les trois pages du devis téléchargé au préalable. Signaler les données fictives, la simulation ProDevis, les coordonnées de démonstration et l’absence d’envoi réel.

## Résultats locaux

Lint, TypeScript, build de production et contrôle des secrets réussis. Vitest 40 sur 40. PostgreSQL embarqué avec migrations, données répétables, rôles et délégation vérifiés. Playwright 12 sur 12 dont le contrôle du TTC sur la ligne correspondante extraite par pdftotext -layout. Test de présentation réussi pour les trois rôles et le refus d’un mauvais code. Aucune exécution distante de la CI ni intervention sur Vercel ou Supabase hébergé pour cette livraison.
