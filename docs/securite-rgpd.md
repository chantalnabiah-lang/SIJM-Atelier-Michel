# Sécurité et confidentialité

En démonstration, utiliser des informations fictives. Les sessions signées durent huit heures avec cookie HttpOnly et SameSite strict, Secure sur HTTPS. Les profils ne se choisissent pas sans mot de passe. Les secrets serveur sont exclus de Git. Le contrôle CI recherche des noms de fichiers et signatures courantes, sans garantie exhaustive.

La consultation des dossiers, devis et médias ainsi que leur modification exigent une attribution, une délégation active ou Bruno. Le serveur applique cette règle avant d’écrire le document partagé. Les tables relationnelles non ouvertes sont fermées par défaut. La clé de service contourne RLS et doit rester sur le serveur. Les délégations du document ne sont pas synchronisées avec les tables de démonstration SQL.

Les fichiers (20 par dossier, 4 Mo chacun) sont privés et téléchargés comme pièces jointes. Ils ne sont jamais envoyés à Gemini. Les notes textuelles sont filtrées localement. Seuls quantité, référence reconnue et cotes explicites peuvent quitter le serveur. Les journaux IA contiennent le nombre de lignes, la source, la durée et les jetons si fournis. Le coût et les jetons réels n’ont pas été mesurés. Pas de transmission d’e-mail client.

Pour retirer une pièce, ouvrir le relevé et choisir Supprimer après contrôle de la pièce. Pour retirer un jeu local, arrêter le serveur, identifier la base dédiée DB_FILE ou michel.sqlite puis la retirer selon les règles de conservation autorisées. En cloud, appliquer la politique du projet aux objets, comptes, données et sauvegardes. Avant mise en production, prévoir limitation des connexions, révocation des sessions, analyse des fichiers, politique de conservation et audit d’impact. Aucune certification RGPD ni validation juridique n’est revendiquée.

## Projet Supabase partagé

Le client serveur cible ateliers_michel. Le script établit ses droits sur ce schéma et ajoute une politique restrictive sur storage.objects pour protéger le bucket privé ateliers-michel-releves même si une politique existante est permissive. Elle laisse les règles des autres buckets en place. Les utilisateurs passent par les routes du serveur pour les pièces. Les schémas ne cloisonnent ni les clés de service ni les comptes Auth, les sauvegardes ou les quotas. Une clé de service compromise peut toucher les deux applications. Éviter cette configuration pour des données sensibles ou des applications sans relation de confiance.

Pour un trajet, le bouton de calcul transmet les deux adresses à OpenRouteService si une clé a été configurée. La saisie manuelle reste disponible. Le test local de cohabitation simule Auth et Storage. Vérifier les règles du projet distant avant de connecter Vercel.
