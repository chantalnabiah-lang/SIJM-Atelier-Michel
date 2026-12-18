# Déploiement de démonstration

Le démarrage local du README ne nécessite aucun service externe. Aucun hébergement public n’est fourni avec cette branche.

## Première installation sur un projet Supabase partagé

1. Vérifier la région du projet, les sauvegardes et la disponibilité du nom ateliers_michel. Depuis la racine avec Node 24, générer le script avec `node supabase/installation.mjs > installation.sql`. Coller le contenu dans SQL Editor et lancer une seule fois avec le rôle administrateur. Le script combine migration et données fictives dans une transaction. Il refuse un schéma contenant déjà des relations ou fonctions et un bucket homonyme. Aucun déplacement de données installées auparavant dans public. Ne pas lancer un reset du projet partagé.

   Le résultat initial attendu est 22 tables, 22 avec RLS, 32 paramètres, 60 produits, 4 fournisseurs et stockage_prive vrai. Pour contrôler à nouveau, exécuter uniquement supabase/verification.sql. Ne pas relancer l’installation. Dans les réglages de la Data API, ajouter ateliers_michel à Exposed schemas en conservant toutes les entrées existantes. Ne pas modifier le chemin de recherche global.

2. Auth est commun aux applications. Vérifier les déclencheurs sur auth.users et les droits des autres applications avant toute création de compte. Ne pas désactiver les inscriptions du projet et ne pas modifier ses redirections. Si une autre application ouvre ses données à tout compte connecté, corriger cette isolation ou utiliser un projet séparé avant de continuer. Créer trois utilisateurs dédiés confirmés, sans invitation, avec des mots de passe aléatoires distincts. Les adresses de démonstration sont anais@michel.example.com, nicolas@michel.example.com et bruno@michel.example.com. Si une adresse est déjà utilisée, interrompre cette étape et adapter le code de connexion. Ne jamais associer automatiquement un compte existant. Remplacer les trois identifiants ci-dessous par les UUID vérifiés dans Authentication > Users.

```sql
insert into ateliers_michel.profiles(id,agent) values
('UUID_ANAIS'::uuid,'Anaïs'),
('UUID_NICOLAS'::uuid,'Nicolas'),
('UUID_BRUNO'::uuid,'Bruno');
```

3. Importer la branche de recette sur Vercel, framework Next.js, racine du dépôt, Node 24, installation npm ci et compilation npm run build. Vérifier la disponibilité de cdg1 (Paris). Définir côté serveur SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET et CRON_SECRET. Générer chaque secret séparément avec un générateur cryptographique de 32 octets minimum. Ne pas configurer les mots de passe locaux. GEMINI_API_KEY et GEMINI_MODEL sont facultatifs. Vérifier la politique réseau et le traitement des données avant activation.
4. Déployer dans un projet de test isolé. Vérifier les six crons GET définis dans vercel.json sur le plan retenu. Chaque route exige Authorization Bearer suivi de CRON_SECRET. Les horaires Vercel sont en UTC, le brief de 07 h 30 UTC correspond à 08 h 30 en hiver et nécessite adaptation en été. L’édition d’un paramètre d’heure ne reprogramme pas Vercel.
5. Vérifier la connexion HTTPS, le refus anonyme des API, le dépôt et retrait de pièces, Gaudin, le PDF, le blocage TVA, les droits et la v2. Vérifier le manifeste, le service worker et l’installation sur le téléphone cible. Ne pas charger de données réelles.
6. Si un contrôle échoue, suspendre les tâches programmées, revenir au déploiement précédent et examiner les journaux sans données personnelles. Restaurer une sauvegarde séparée seulement après validation du propriétaire.

## Présentation sans comptes Supabase Auth

Pour le devoir, remplacer uniquement l’étape de création des utilisateurs par l’exécution de supabase/demo.sql après l’installation initiale. Conserver ateliers_michel dans les schémas de la Data API. La nouvelle table demo_state est réservée au serveur. Les paramètres et dossiers fictifs proviennent du jeu local initial, les médias sont rangés sous demo/ dans le bucket privé. Chaque participant ayant le code peut choisir tous les rôles et partager les modifications du groupe. Ne charger aucune donnée réelle.

Configurer DEMO_MODE=true et DEMO_ACCESS_CODE (code aléatoire privé de 16 caractères minimum, distinct de SESSION_SECRET). Conserver les autres variables serveur de l’étape 3. Redéployer. Sans code valide, la connexion est refusée. Changer le code invalide les sessions de démonstration. Désactiver DEMO_MODE rétablit le parcours normal avec comptes et données séparés. Les données de démonstration ne sont pas supprimées automatiquement. En local, le stockage SQLite utilise un fichier distinct avec le suffixe .demo.sqlite.

## Audio en hébergement

Définir ONNXRUNTIME_NODE_INSTALL_CUDA=skip pour l’installation npm. Ne pas embarquer .voix dans Vercel. Sur Vercel, le navigateur utilise Whisper Tiny quantifié via WebAssembly. Le premier usage dépend du téléchargement des poids Hugging Face et du moteur WASM. Vérifier cette étape sur le réseau cible, les ressources mémoire du téléphone, la permission micro en HTTPS et la transcription du fichier de test avant démonstration. La validation locale de Whisper Small sous Python ne couvre pas ce chemin. En cas d’indisponibilité, saisir manuellement le relevé.

## Calcul d’itinéraire

Configurer ORS_API_KEY côté serveur uniquement. Dans l’étape du trajet, le bouton de calcul transmet les adresses de départ et de destination à OpenRouteService. Utiliser uniquement des adresses fictives pour la démonstration. Vérifier les deux libellés proposés avant de confirmer. Les durées sont arrondies à la minute supérieure et la distance au dixième de kilomètre supérieur. En cas d’échec, saisir le trajet aller. La recette automatisée simule le géocodage et le trajet.

## Groq facultatif — ticket 43

Créer une clé dédiée dans la console Groq. Révoquer toute clé exposée et vérifier l’usage du compte. Dans Vercel, conserver GROQ_API_KEY côté serveur, sans préfixe NEXT_PUBLIC_, uniquement dans l’environnement de confiance. Redéployer la révision contenant le connecteur après tout changement. Ne jamais saisir de secret dans le code ou les tickets.

Quand GROQ_API_KEY est présente, Groq vérifie les lignes filtrées (référence, quantité, largeur et hauteur) à la place de Gemini. GROQ_TEXT_MODEL permet de remplacer le modèle proposé si le catalogue du compte diffère. Seule une réponse strictement conforme est acceptée. Une erreur ou une divergence entraîne un retour au mode déterministe. Aucun calcul de prix ne dépend du modèle.

La transcription initiale utilise Whisper local ou navigateur. Pour une seconde transcription externe, activer GROQ_AUDIO_ENABLED=true et configurer éventuellement GROQ_AUDIO_MODEL. Dans les pièces jointes, choisir Essayer Groq puis confirmer. Le fichier audio intégral est alors communiqué à Groq sous un nom générique. Réserver cette option aux mémos fictifs autorisés sans données personnelles. Le nom générique ne masque pas la voix. Contrôler les cotes avant ajout au relevé. En cas d’indisponibilité, le traitement revient à Whisper. Pour couper l’accès, révoquer la clé chez Groq, supprimer la variable et redéployer.

## Mise à niveau V9 dans un projet partagé

Sauvegarder le schéma ateliers_michel et les objets privés. Sur une copie conforme à la première migration, appliquer dans cet ordre les migrations manquantes uniquement.

1. `supabase/migrations/202612180001_portefeuilles.sql` restreint la lecture et tient compte du début de délégation.
2. `supabase/migrations/202612180002_metriques.sql` autorise uniquement le rôle de service à insérer les compteurs dans appels_ia via le nouveau droit. Aucune clé de service dans le navigateur.
3. `supabase/migrations/202612180003_tarifs.sql` ajoute la consultation interne tarif_a_date par référence et date. Le tarif retenu est le dernier en vigueur. La remise est séparée du prix HT. Le moteur local continue à utiliser son catalogue embarqué.
4. Vérifier `supabase/verification.sql` puis, avec deux sessions distinctes, contrôler l’accès direct aux PDF et aux photos. Tester le nouveau code sur une URL de préproduction avant de l’associer au domaine principal.

Pour une installation neuve, la commande du README assemble déjà ces migrations. Ne pas rejouer le script initial sur les tables existantes. En cas de retour arrière, restaurer le déploiement précédent et conserver les restrictions d’accès. Si une restauration de données s’impose, utiliser la copie sauvegardée et contrôler les correspondances entre les fichiers et leurs références. Aucune restauration distante n’a été exécutée.
