# GORETROC V2 — préparation au test

Les identifiants Appwrite du projet existant sont intégrés dans `appwrite.config.js`.
Aucun secret serveur n'est placé dans le navigateur.

## Fonctionnalités préparées
- Inscription et connexion Appwrite.
- Lecture et publication d'annonces via la table `listings`.
- Ajout d'une photo facultative (image de 5 Mo maximum) dans `goretroc-images`.
- Favoris conservés localement sur l'appareil.

## Non encore validé
La connexion réelle, les permissions, les publications et l'envoi de photos n'ont pas encore été testés sur le domaine hébergé. La messagerie n'est pas activée. Voir `docs/DEMARRAGE_APPWRITE.md` avant tout test.


## Diagnostic corrigé

Ouvrez `diagnostic-appwrite.html`. La page vérifie séparément le SDK Appwrite, la configuration, le client GORETROC, l’API et la lecture des annonces. Elle indique les fichiers ou composants manquants sans provoquer d’erreur JavaScript secondaire.
