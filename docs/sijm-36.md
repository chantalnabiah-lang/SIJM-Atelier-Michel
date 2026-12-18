# Recette SIJM des Ateliers Michel

Cette matrice suit les 36 tickets transmis. Les résultats concernent la version locale V9. Aucun statut ne vaut validation du jury ou clôture GitHub.

| Ticket | Exigence | État, preuve et suite |
|---|---|---|
| SIJM-01 | Délimiter le MVP et inventorier l’existant | Partiel — Inventaire ci-dessous. Validation des six membres à recueillir. |
| SIJM-02 | Reprendre la maquette dans Next.js et TypeScript | Partiel — Logo, DM Sans, accueil, navigation et parcours du JSON V9 intégrés. Écrans secondaires et connexion adaptés, conformité complète à vérifier. |
| SIJM-03 | Créer le schéma PostgreSQL et les migrations Supabase | Partiel — Migrations et seed testés dans tests/database.mjs. L’application utilise encore le document partagé de démonstration. |
| SIJM-04 | Cartographier et isoler les 46 nœuds n8n | Bloqué — Export original des 46 nœuds n8n absent. Aucun scénario n8n certifié. |
| SIJM-05 | Construire le catalogue et les cas de référence | Partiel — Catalogue et scénarios dans pricing et model. Trois jeux complets de pièces terrain à constituer. |
| SIJM-06 | Définir les règles de protection des données de chantier | Partiel — Voir securite-rgpd.md. Purge complète des sauvegardes à valider avec les hébergeurs. |
| SIJM-07 | Sécuriser les comptes et les médias avec RLS | Partiel — Filtrage serveur des dossiers, PDF et médias et politiques SQL. Authentification pédagogique, essai distant à faire. |
| SIJM-08 | Créer le connecteur ProDevis simulé | Opérationnel localement — SimulatedProDevis contrôle import, doublons, recherche et versions. Aucune connexion ELCIA. |
| SIJM-09 | Relier les contacts, dossiers et propriétaires aux données persistantes | Partiel — Création, modification, doublons et attribution contrôlés côté serveur. Historique multi-chantiers à confirmer. |
| SIJM-10 | Ouvrir un relevé depuis une visite ou un appel | Partiel — Relevé et sauvegarde des notes, reprise du brouillon dans wizard. Vérifier tous les points d’entrée. |
| SIJM-11 | Capturer les mémos vocaux, photos et croquis | Partiel — Dix aperçus et refus du micro vérifiés sous Chromium. Essai de cinq minutes sur téléphone à faire. |
| SIJM-12 | Extraire les cotes et transcrire les mémos avec Gemini | Partiel — MP3 transcrit localement avec Whisper. Cotes en mm, cm et m contrôlées. Analyse Gemini sur consentement à tester avec une clé active. |
| SIJM-13 | Versionner les constantes de chiffrage | Opérationnel localement — Historique des paramètres et instantanés dans model et desk. |
| SIJM-14 | Calculer pose, dépose et durée du chantier | Opérationnel localement — Tests de pose, dépose, 466,40 € HT et plafond dans unit.test.ts. |
| SIJM-15 | Calculer les trajets et la restauration | Partiel — Calcul, correction des véhicules et saisie manuelle. ORS testé avec réponses simulées. |
| SIJM-16 | Dissocier prix catalogue et préférences fournisseurs | Opérationnel localement — Deux fenêtres à 870 € HT. Préférences par famille et échéance Millet au 30 juin 2026 prises en compte. |
| SIJM-17 | Calculer l’habillage et détecter le sur-mesure | Partiel — Habillage et faisabilité obligatoire pour le sur-mesure. Limites fabricants à renseigner. |
| SIJM-18 | Établir la grille de contrôle TVA par ligne | Partiel — Trois taux et contrôles Uw et Sw. Traitement de l’habillage et éligibilité à confirmer. |
| SIJM-19 | Unifier les calculs HT, TVA et TTC | Opérationnel localement — Répartition des frais, option à prix explicite et surcharge testées dans unit.test.ts. |
| SIJM-20 | Faire valider la fiche de contrôle par le commercial | Partiel — Trois niveaux d’alerte, motif et validation liés au brouillon et au contact. Historique non exhaustif des modifications. |
| SIJM-21 | Gérer les confirmations fournisseur et les versions | Opérationnel localement — Réponses partielles de deux fournisseurs sur brouillon et devis envoyé, refus de modification concurrente et v2 testés. Commande bloquée avant résolution. |
| SIJM-22 | Générer le devis PDF A4 et son aperçu | Partiel — PDF A4 de trois pages vérifié sur Dupont. Compléter les variables MICHEL_* et faire valider assurance, certifications, acompte et conditions. |
| SIJM-23 | Envoyer le devis validé par Gmail via n8n | Bloqué — Envoi simulé journalisé. Aucune livraison Gmail ni identification de message réel. |
| SIJM-24 | Compléter le compte rendu d’appel | Opérationnel localement — Issues d’appel, note et rappel dans home et desk. |
| SIJM-25 | Automatiser les échéances et l’expiration | Opérationnel localement — Expiration à J+30, rappel manuel et protection contre les doublons dans model. |
| SIJM-26 | Envoyer le brief quotidien et suivre les réponses fournisseurs | Partiel — Tâches locales. Distribution réelle du brief et lecture des réponses à connecter. |
| SIJM-27 | Déléguer des contacts pendant une absence | Partiel — Dates de délégation et transfert contrôlés. Réception effective des rappels externes à tester. |
| SIJM-28 | Synchroniser les visites avec Google Agenda | Partiel — Agenda sur sept jours, replanification le dimanche et export ICS. Synchronisation Google en attente des accès OAuth. |
| SIJM-29 | Comparer les fournisseurs et leurs alternatives | Partiel — Classement par glisser-déposer et TTC projeté. Compositions avec fixe et imposte en attente de références catalogue. |
| SIJM-30 | Afficher les indicateurs réels du portefeuille | Opérationnel localement — Indicateurs et filtre commercial dans reports. CA rapproché des dossiers dans desk.spec.ts. |
| SIJM-31 | Reprendre les écarts de l’audit UX et tester sur mobile | Partiel — Tests Chromium à 375 et 1 440 px. Audit UX complet et essais iPhone et Android à réaliser. |
| SIJM-32 | Automatiser la recette des règles de calcul avec le référent technique | Partiel — Bornes et comparaison du PDF dans tests. Recette avec le référent technique à obtenir. |
| SIJM-33 | Valider le parcours complet avec les trois profils | Partiel — Trois profils testés. Révision automatisée sous Anaïs, recette nominative complète à rejouer. |
| SIJM-34 | Chiffrer les coûts et le gain de temps | Partiel — Calculateur de budget et durée moyenne comparée aux 75 minutes déclarées. Cinq minutes reste un objectif. Tarifs datés et mesures terrain manquants. |
| SIJM-35 | Préparer le déploiement et la reprise du projet | Partiel — Build local, migrations et guide disponibles. Vercel, restauration hébergée et n8n à valider. |
| SIJM-36 | Préparer le kit jury et la démonstration de secours | Partiel — Guide de sept minutes et kit hors ligne de dix pages générés. Répétition en équipe à faire. |

## Arbitrages pour le devis

Le document Marine Dupont sert de modèle graphique. Les montants sont recalculés. Le taux de base est 53 € HT/h contre 55 € dans le modèle. Deux fenêtres PVC coûtent 870 € contre 869,98 € dans le modèle. La surcharge de 3,5 % sur 1 573,78 € et 539 € vaut 73,95 € après arrondi. Le scénario Dupont du jeu initial utilise une autre composition. Les pages de détail se prolongent si les lignes ne tiennent pas sur une page. Les numéros incluent le dossier pour limiter les collisions.

## Installation existante

Pour une base conforme aux migrations précédentes, sauvegarder le schéma ateliers_michel puis appliquer dans l’ordre les migrations manquantes de supabase/migrations, 202612180001_portefeuilles.sql, 202612180002_metriques.sql puis 202612180003_tarifs.sql. Ne pas rejouer le script de première installation. Vérifier les droits sur une copie avant mise en production. Une restauration doit aussi rétablir les objets privés et la version de l’application correspondant au schéma.

## Budget à 22 devis par mois

Additionner les abonnements mensuels, l’hébergement et le stockage facturé, puis 22 fois le coût moyen des appels IA, minutes audio et recherches cartographiques par devis. Déduire uniquement les quotas gratuits réellement disponibles. Aucun tarif daté ni facture fourni. Aucun gain mesuré sur des utilisateurs réels. Les chronomètres des tests ne mesurent pas le temps de travail commercial.

## Démonstration de secours

Suivre guide-demonstration.md. Hors connexion, présenter les captures de Ma journée puis les trois pages du devis téléchargé au préalable. Signaler la simulation ProDevis, les coordonnées de démonstration et l’absence d’envoi réel.

## Résultats locaux

Lint, TypeScript, build de production et contrôle des secrets réussis. Vitest 52 sur 52. PostgreSQL embarqué avec migrations, données répétables, rôles et délégation vérifiés. Playwright 18 sur 18 dont le contrôle du TTC sur la ligne correspondante extraite par pdftotext -layout. Test de présentation réussi pour les trois rôles et le refus d’un mauvais code. La PR #47 déclenche GitHub Actions et une prévisualisation Vercel. La production et Supabase hébergé restent à vérifier.
