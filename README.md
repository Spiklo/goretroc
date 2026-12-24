# GORETROC — PWA de démonstration

## Ce qui fonctionne
- Interface responsive pensée pour iPhone.
- Navigation Accueil / Messages / Déposer / Favoris / Profil.
- Recherche instantanée et filtres par catégorie.
- Fiche détaillée de chaque annonce.
- Publication d'annonces avec sauvegarde locale.
- Favoris sauvegardés localement.
- Conversations et envoi de messages simulés.
- Manifest PWA et service worker pour cache hors ligne après première visite.

## Tester sur iPhone
Une PWA doit être servie en HTTPS pour pouvoir être installée correctement.

1. Décompressez l'archive.
2. Publiez le contenu du dossier sur un hébergement HTTPS (par exemple Netlify ou GitHub Pages).
3. Ouvrez l'adresse HTTPS dans Safari sur l'iPhone.
4. Touchez Partager, puis « Sur l’écran d’accueil », puis Ajouter.
5. Lancez GORETROC depuis l'icône ajoutée.

## Tester en local sur ordinateur
Depuis le dossier du projet, lancez un serveur statique, par exemple :
`python3 -m http.server 8000`
Puis ouvrez `http://localhost:8000`. Le mode d'installation PWA exige HTTPS (localhost est une exception pour le développement).

## Tests automatiques
`node --test tests/*.test.mjs` (Node 22, rien à installer). Ils vérifient le formulaire d'annonce.

## Ville trouvée par le code postal
`formulaire.js` interroge l'API publique et gratuite `geo.api.gouv.fr`, sans clé. Seul le code postal est envoyé. Si le service ne répond pas, la ville s'écrit à la main.

## Photo d'une annonce
La photo est réduite à 1 600 px et convertie en JPEG sur le téléphone, ce qui retire aussi le lieu de prise de vue, puis envoyée à Appwrite. Le bucket doit autoriser `Create` au rôle `Users` (voir `docs/DEMARRAGE_APPWRITE.md`).

## Limites de cette version
C'est un prototype front-end fonctionnel. Les annonces, favoris et données de démonstration sont stockés sur l'appareil via localStorage. Il n'y a pas encore de compte utilisateur réel, de base de données partagée, d'upload photo, de géolocalisation réelle, de notifications push, ni de messagerie entre appareils. Les messages sont simulés. Pour un lancement public, il faudra ajouter un backend, l'authentification, la modération, les règles de confidentialité et les protections anti-fraude.

## Personnalisation
- Les annonces de départ se trouvent dans `seedListings` dans `app.js`.
- Les couleurs et la mise en page se trouvent dans `styles.css`.
- Le nom et les icônes PWA se configurent dans `manifest.webmanifest`.
