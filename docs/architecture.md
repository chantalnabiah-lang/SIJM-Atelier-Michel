# Architecture et flux

Voir le schéma dans le README. Monolithe Next.js, React, TypeScript strict, Tailwind, Lucide, composant Button local de style shadcn utilisant Radix et CVA, graphiques Recharts. Le formulaire appelle les mêmes fonctions pures de calcul que le serveur. Le serveur valide les lignes, recalcule et signe la prévisualisation. Une modification de version, de prix ou de paramètres impose une nouvelle validation.

## Persistance

En local, SQLite conserve un état JSON versionné et une table de pièces. Une révision concurrente fait échouer la sauvegarde. Avec Supabase, Auth valide le profil, Storage conserve les pièces et workspace_state conserve les dossiers dans une ligne protégée. Les routes serveur font respecter les droits sur ce document. La migration définit aussi les relations normales et leurs politiques. La table parametres alimente le premier démarrage Supabase et un déclencheur répercute les versions suivantes. Les écritures CRM ne sont pas encore ventilées dans les tables relationnelles. Les profils et les produits SQL sont distincts du jeu local.

## Interfaces

- POST /api/desk gère les sessions, la lecture, les relevés, les paramètres, les appels et les transitions de dossier.
- POST /api/pdf rend le projet et sa preuve. GET /api/pdf lit une version sauvegardée. Les données de calcul d’une version envoyée sont figées.
- /api/media dessert les fichiers authentifiés. Les six routes /api/jobs utilisent une clé par journée de Paris ou par mois pour la revue des paramètres.
- SimulatedProDevis utilise un catalogue local et les méthodes searchProducts, getProduct, getPriceForDimensions et exportQuote. Pour Elcia, implémenter le contrat dans un adaptateur serveur après confirmation du format, des unités, de la pagination et de l’authentification.
- Le serveur valide les lignes de relevé avant le fournisseur LLM. Les sorties divergentes déclenchent un retour explicite en démo. Le modèle ne chiffre rien.
