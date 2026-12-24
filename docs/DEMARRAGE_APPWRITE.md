# GORETROC — préparation du test Appwrite

## Identifiants déjà intégrés
- Endpoint : `https://fra.cloud.appwrite.io/v1`
- Project ID : `6b2881c90024ff10baa0`
- Database ID : `6b2888dd002d7143820d`
- Table ID : `6b288b5f0003d1a6b43c`
- Bucket ID : `6b28937700191992bade`

Ne crée pas de nouveau projet et ne touche pas à Troc-France.

## Structure attendue de `listings`
Vérifie les colonnes personnalisées suivantes :
- `title` : Varchar 255, obligatoire
- `description` : Text, obligatoire
- `category` : Varchar 100, obligatoire
- `listing_type` : Varchar 30, obligatoire
- `city` : Varchar 120, obligatoire
- `postal_code` : Varchar 10, facultatif
- `owner_id` : Varchar 36, obligatoire
- `status` : Varchar 30, obligatoire
- `image_ids` : Varchar 255, facultatif, **champ simple, pas Array** pour cette version

Ne crée pas les colonnes système `$id`, `$createdAt`, `$updatedAt`.

## Permissions à appliquer prudemment
### Table `listings`
1. Active Row Security (sécurité au niveau des lignes).
2. Au niveau de la table, autorise uniquement `Create` au rôle `Users` (utilisateurs connectés).
3. N'accorde pas `Update` ou `Delete` globalement au rôle `Users`.
4. N'accorde pas `Read` globalement au rôle `Users` : les annonces publiques reçoivent leur permission `read(any)` au moment de leur création.
5. Les permissions individuelles de chaque ligne doivent laisser la lecture publique et réserver modification/suppression à son propriétaire.

### Bucket `goretroc-images`
1. Active File Security.
2. Au niveau du bucket, autorise uniquement `Create` au rôle `Users` (utilisateurs connectés). Ne donne rien à `Any`. Limite les fichiers à 5 Mo et à l'extension `jpg`.
3. L'application attribue à chaque fichier `read(any)` et `update/delete(user propriétaire)`.
4. Si Appwrite refuse l'envoi, ne rends pas le bucket public globalement pour contourner l'erreur : vérifie les permissions par fichier et le rôle connecté.

## Test de diagnostic
Héberge le dossier complet sur un domaine HTTPS et vérifie que ce domaine est déclaré dans Appwrite > Platforms > Web. Ouvre ensuite `diagnostic-appwrite.html` :
- SDK chargé : attendu
- API joignable / aucun utilisateur connecté : attendu si tu n'es pas connecté
- lecture publique des annonces : le diagnostic doit afficher le nombre de lignes ou une erreur de permission.

`localhost` ne suffit pas une fois le site publié sur un autre domaine : le nom d'hôte réel doit aussi être ajouté comme plateforme Web.

## État fonctionnel honnête
- Comptes Appwrite : code préparé, test réel restant.
- Lecture et publication d'annonces : code raccordé, test réel et permissions restants.
- Photos : envoi et aperçu préparés, test réel et droits du bucket restants.
- Favoris : enregistrés localement sur cet appareil, non synchronisés.
- Messagerie : non activée ; aucune conversation ni aucun message n'est simulé comme envoyé.
- Paiement, notifications push et géolocalisation précise : non intégrés.

Aucune mise en production n'est validée tant que les tests réels ne sont pas passés.
