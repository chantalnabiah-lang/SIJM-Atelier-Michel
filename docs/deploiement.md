# Déploiement de démonstration

Le démarrage local du README ne nécessite aucun service externe. Aucun hébergement public n’est fourni avec cette branche.

1. Créer un projet Supabase de démonstration en UE. Dans une base neuve, exécuter supabase/migrations/202612170001_michel.sql puis supabase/seed.sql. Vérifier 32 paramètres, 60 produits, 4 fournisseurs, le bucket privé releves et les règles RLS. Le test PGlite simule les schémas gérés par Supabase.
2. Dans Auth, désactiver les inscriptions publiques et créer trois comptes confirmés avec des mots de passe distincts et aléatoires. Leurs e-mails fictifs sont anais@michel.example.com, nicolas@michel.example.com et bruno@michel.example.com. Les associer dans l’éditeur SQL administrateur.

```sql
insert into public.profiles(id,agent)
select u.id,v.agent from auth.users u
join (values ('anais@michel.example.com','Anaïs'),
('nicolas@michel.example.com','Nicolas'),
('bruno@michel.example.com','Bruno')) as v(email,agent)
on u.email=v.email;
```

3. Importer la branche de recette sur Vercel, framework Next.js, racine du dépôt, Node 24, installation npm ci et compilation npm run build. Vérifier la disponibilité de cdg1 (Paris). Définir côté serveur SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET et CRON_SECRET. Générer chaque secret séparément avec un générateur cryptographique de 32 octets minimum. Ne pas configurer les mots de passe locaux. GEMINI_API_KEY et GEMINI_MODEL sont facultatifs. Vérifier la politique réseau et le traitement des données avant activation.
4. Déployer dans un projet de test isolé. Vérifier les six crons GET définis dans vercel.json sur le plan retenu. Chaque route exige Authorization Bearer suivi de CRON_SECRET. Les horaires Vercel sont en UTC, le brief de 07 h 30 UTC correspond à 08 h 30 en hiver et nécessite adaptation en été. L’édition d’un paramètre d’heure ne reprogramme pas Vercel.
5. Vérifier la connexion HTTPS, le refus anonyme des API, le dépôt et retrait de pièces, Gaudin, le PDF, le blocage TVA, les droits et la v2. Vérifier le manifeste, le service worker et l’installation sur le téléphone cible. Ne pas charger de données réelles.
6. Si un contrôle échoue, suspendre les tâches programmées, revenir au déploiement précédent et examiner les journaux sans données personnelles. Restaurer une sauvegarde séparée seulement après validation du propriétaire.

## Audio en hébergement

Définir ONNXRUNTIME_NODE_INSTALL_CUDA=skip pour l’installation npm. Ne pas embarquer .voix dans Vercel. Sur Vercel, le navigateur utilise Whisper Tiny quantifié via WebAssembly. Le premier usage dépend du téléchargement des poids Hugging Face et du moteur WASM. Vérifier cette étape sur le réseau cible, les ressources mémoire du téléphone, la permission micro en HTTPS et la transcription du fichier de test avant démonstration. La validation locale de Whisper Small sous Python ne couvre pas ce chemin. En cas d’indisponibilité, saisir manuellement le relevé.

## Calcul d’itinéraire

Configurer ORS_API_KEY côté serveur uniquement. Dans l’étape du trajet, le bouton de calcul transmet les adresses de départ et de destination à OpenRouteService. Utiliser uniquement des adresses fictives pour la démonstration. Vérifier les deux libellés proposés avant de confirmer. Les durées sont arrondies à la minute supérieure et la distance au dixième de kilomètre supérieur. En cas d’échec, saisir le trajet aller. La recette automatisée simule le géocodage et le trajet.
