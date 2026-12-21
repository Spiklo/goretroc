# Administration et exploitation de GORETROC V2

## Ce qui sera automatisé

- Création du profil après inscription.
- Contrôle des droits d'accès par Supabase Row Level Security (RLS).
- Horodatage des modifications.
- Notifications applicatives liées aux événements (à connecter dans les fonctions serveur).
- Collecte des erreurs applicatives minimales pour diagnostic.
- File de modération des annonces et signalements.
- Possibilité d'activer un mode maintenance et de désactiver temporairement une fonctionnalité via des paramètres serveur (à implémenter dans l'interface d'administration).

## Ce qui restera sous décision humaine

- Suspension ou réactivation d'un compte.
- Retrait d'une annonce litigieuse.
- Traitement d'un signalement.
- Modification des catégories et règles de publication.
- Activation d'une nouvelle version de l'application.
- Décision de restaurer une sauvegarde ou de revenir à une version précédente.

Une application ne doit pas modifier seule son propre code ni s'accorder des droits administrateur. Les erreurs seront détectées et consignées ; l'administrateur recevra des informations utiles et pourra intervenir avec des actions contrôlées.

## Rôles

- `member` : membre normal.
- `moderator` : modération des annonces et signalements, sans accès aux réglages critiques.
- `admin` : gestion complète des utilisateurs, contenus, catégories, paramètres et journaux.

Le rôle n'est jamais modifiable depuis le profil public. La promotion du premier administrateur se fait côté serveur depuis le tableau de bord Supabase.

## Tableau de bord administrateur prévu

1. Vue d'ensemble : membres, annonces, échanges, signalements ouverts.
2. Annonces : rechercher, masquer, rétablir, archiver.
3. Membres : consulter, suspendre, réactiver.
4. Signalements : examiner, traiter, conserver une trace de la décision.
5. Catégories : créer, renommer, désactiver, réordonner.
6. Exploitation : erreurs récentes, mode maintenance, activation/désactivation de fonctions.
7. Journal d'audit : qui a fait quoi et quand.

## Garde-fous indispensables

- Pas de clé `service_role` dans le navigateur.
- Double confirmation pour les actions destructrices.
- Journalisation des actions administrateur.
- Sauvegardes et procédure de restauration testée.
- Environnements de test et production séparés.
- Les erreurs ne doivent pas journaliser de mots de passe, jetons de session, messages privés complets ou données sensibles.

## Automatisations supplémentaires du socle SQL

- Un profil est créé automatiquement à l'inscription.
- Une proposition acceptée réserve l'annonce dans la même transaction et crée la conversation privée.
- Le troc ne passe à l'état terminé qu'après confirmation des deux participants.
- Les transitions sensibles sont contrôlées côté base, et non uniquement par l'interface.
- Les actions de changement de rôle, suspension de compte, modération et traitement des signalements disposent de fonctions serveur dédiées et d'une trace d'audit.

## Automatisations du socle SQL

- Un profil est créé automatiquement à l'inscription.
- Une proposition acceptée réserve l'annonce dans la même transaction et crée la conversation privée.
- Le troc ne passe à l'état terminé qu'après confirmation des deux participants.
- Les transitions sensibles sont contrôlées côté base, et non uniquement par l'interface.
- Les changements de rôle, suspensions, décisions de modération et traitements de signalements disposent de fonctions serveur dédiées et d'une trace d'audit.
