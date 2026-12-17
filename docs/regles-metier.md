# Règles de chiffrage

Les fonctions de src/modules/pricing manipulent des montants en centimes. Le fichier parametres.json reprend les 32 champs initiaux de la section 4. Le formulaire conserve les heures cumulées par ligne et les trajets aller simples. Les fournitures sont au prix catalogue, sans coefficient. Les données internes des accords sont exclues des documents.

## Dupont

Le dossier pédagogique propose une référence fictive à 1 573,78 € HT, une cote de 1 200 × 1 150 mm et une unité. Ces choix permettent de reproduire la base de l’exercice. La section 5 impose les heures et les montants, sans donner cette référence.

- Pose avec accès difficile, 7 × 1,15 = 8,05 h. Dépose, 1,8 × 1,15 = 2,07 h. Total de 10,12 h à 53 € soit 536,36 € HT.
- 10,12 / 3 / 7 donne 0,482 jour, arrondi à 0,5. Le trajet de 22 minutes reste visible à 0 €.
- Repas, 2 × (10,12 + 44 / 60 × 3) = 24,64 €. Surcharge, 3,5 % de 2 110,14 € = 73,85 € arrondis.
- Total HT de 2 208,63 €. À 5,5 % sur la totalité, la TVA vaut 121,47 € et le TTC 2 330,10 €. Le montant de 2 312,73 € dans le cas de révision est une entrée indépendante. Aucune correction artificielle n’a été appliquée.

## Déplacement, habillage, révisions

Pour 60 min et 60 km aller, la fraction payante vaut 15/60. Avec deux allers-retours, les heures coûtent 159 € et le kilométrage coûte 120 × 0,25 × 0,65 × 2 = 39 € par véhicule. Les deux résultats sont donc 198 et 237 €. L’ancien forfait de 12,50 € du prototype est supprimé.

La taille inférieure est retenue si les deux écarts sont compris entre 0 et deux fois la tolérance. Pour 1 230 × 1 180, le cadre 1 200 × 1 150 donne 4,70 m, 84,60 € et 1 h à 53 €. Les frais communs sont répartis au prorata avec conservation des centimes.

Un écart négatif maintient le prix. Au-delà de 5 % TTC ou 150 € HT, une version révisée est à envoyer manuellement. Les deux exemples de révision testent directement la décision sur les deltas de la section 5. La confirmation complète recalcule également la surcharge applicable au nouveau prix. La v1 reste lisible.
