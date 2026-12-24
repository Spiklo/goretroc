# GORETROC — application iPhone (Expo)

Étape 1 : base du projet, thème clair « Soleil » (jaune et bleu), icône, navigation.

## Contenu
- `src/theme.ts` : couleurs, tailles, typographie du thème « Soleil ».
- `src/components/Glass.tsx` : fond, cartes blanches, boutons.
- `src/app/(tabs)/` : Accueil, Messages, Déposer, Favoris, Profil.
  La barre d'onglets est native : sur iOS 26 elle prend l'effet Liquid Glass d'Apple.
- `src/app/annonce/[id].tsx` : fiche d'une annonce.
- `assets/icon.png` : icône retenue par Ben (deux flèches et le nom), dessin source dans `assets/icon.svg`.
- `assets/logo.png` : la même sans le nom, pour les petites tailles (haut de l'accueil, onglet du navigateur).
  Les autres propositions sont dans `assets/propositions-icone/`.

## Étape 2 (faite) : comptes
- Base Supabase partagée avec Échangeo (projet « Troc-France »), tables GORETROC préfixées `gt_`.
  Scripts : `supabase/migrations/`. Une inscription GORETROC ne crée pas de profil Échangeo.
- Inscription (pseudo, e-mail, mot de passe, particulier/pro, case 18 ans + CGU obligatoire),
  connexion, déconnexion, suppression du compte dans l'app.
- Un membre Échangeo qui se connecte à GORETROC accepte les CGU GORETROC avant d'entrer.
- Pages CGU et confidentialité dans l'app (`src/data/legal.ts`).
- Nouvel accord : un membre qui a accepté une ancienne version voit « Nos conditions ont changé » et doit accepter pour continuer.

### Changer les conditions
1. Modifier le texte dans `src/data/legal.ts` et sa date `MAJ`.
2. Changement important : avancer `TERMS_VERSION` et réécrire `CHANGEMENTS` (le résumé montré aux membres).
3. Lancer `npm test` : il signale un texte modifié et donne l'empreinte à recopier dans `tests/conditions.test.mjs`.

La migration `007_goretroc_nouvel_accord.sql` doit être appliquée à la base **avant** de publier cet écran.
Essai annulé dans `supabase/essais/`, retour en arrière dans `supabase/retour-arriere/`.

## Étape 3 (faite) : annonces
- Accueil présenté comme celui d'Échangeo : Rechercher, Découvrir (7 cartes), Catégories, Dernières annonces.
- « Autour de moi » (`/autour`) : par ville, code postal ou position. La ville est cherchée sur data.geopf.fr (Géoplateforme de l'État, gratuit). « Dons gratuits » (`/dons`) : tous les dons.
- Accueil branché sur la base : recherche (sans accents), filtres Échange / Don / Service et 9 catégories, actualisation en tirant vers le bas.
- Déposer : jusqu'à 3 photos (5 Mo max chacune), titre, type, catégorie, description, « je cherche », ville, code postal.
- Fiche annonce : photos à faire glisser, auteur, favoris, suppression par l'auteur.
- Favoris enregistrés sur le compte. Profil : « Mes annonces ».

## Étape 4 (faite) : messagerie et sécurité
- Messages : liste des conversations, discussion avec mise à jour toutes les 5 secondes.
- « Contacter » sur une annonce ouvre (ou retrouve) la conversation.
- Signaler une annonce ou un membre (7 motifs), avec option de bloquer en même temps.
- Bloquer : ses annonces et messages disparaissent, plus aucun échange possible. Déblocage dans Profil.
- 3 signalements : annonce masquée automatiquement en attendant ta décision (table gt_reports dans Supabase).

## Étape 5 (faite) : finitions
- Recherche côté serveur, sans accents (« velo » trouve « Vélo »), par pages de 30 (« Voir plus »).
- « Autour de moi » : 5, 10, 25 ou 50 km, distance affichée sur chaque annonce (position arrondie à ~1 km).
- Modifier une annonce (textes et photos). Photos réduites à 1600 px et compressées avant l'envoi.
- Mot de passe oublié : lien par e-mail qui rouvre l'app sur « Nouveau mot de passe ».
- Messages instantanés (temps réel), avec vérification de secours toutes les 20 s.
- Écran « Modération des signalements » (visible seulement par les comptes de la table gt_admins) :
  masquer, supprimer, rétablir ou classer.

## À régler dans Supabase (une fois)
- Authentication > URL Configuration > Redirect URLs : ajouter `goretroc://**` et `exp://**`
  (sinon le lien « mot de passe oublié » ne rouvre pas l'app).

## Pas encore branché
- Notifications et dons par achat intégré Apple (nécessitent le compte Apple Developer et une version de test de l'app).

## Vérifié
- 7 tests messagerie/signalement/blocage et 7 tests de sécurité sur la base (CGU obligatoires, usurpation, blocage…) : tous réussis.
- `npx tsc --noEmit` : aucune erreur.
- `npm test` : tests automatiques de l'ouverture des alertes et de l'aide à la rédaction (dossier `tests/`, Node.js 22.18 ou plus récent).
- `npx expo export --platform ios` : le paquet iOS se construit.
