---
name: tester
description: Vérifier qu'un changement de GORETROC marche vraiment. À utiliser après un changement de code, ou pour « teste », « vérifie que ça marche », « écris des tests ».
argument-hint: "[écran ou fonction à tester]"
---

# Tester

À tester : $ARGUMENTS

1. **Lister les cas** : le cas normal, le champ vide, la saisie trop longue ou étrange, l'erreur du serveur, le petit écran.
2. **Contrôler l'app** (branche `app-iphone`) : `npm install` suivi de `git checkout package-lock.json` (`npm ci` échoue tant que ce fichier est incomplet), puis `npm run typecheck`, puis `npx expo export -p web`. Noter ce qui échouait déjà avant le changement.
3. **Regarder l'écran** avec Playwright quand c'est possible, à la taille d'un téléphone : servir le dossier `dist` puis ouvrir la page. Si la session ne peut pas joindre Supabase, les annonces ne se chargent pas : le dire, ce n'est pas une panne de l'app.
4. **Prouver que le contrôle sert** : vérifier que le défaut était visible avant la correction.

## Règles
- Ne jamais créer de faux membre, de fausse annonce ou de faux signalement dans la vraie base.
- Pour une règle de la base, essayer dans une transaction annulée, avec l'accord de la propriétaire.
- Ne jamais affaiblir un contrôle pour qu'il passe.
- Le web et Chrome ne remplacent pas un vrai iPhone : donner la liste courte des gestes à essayer à la main.

## Compte rendu
Ce qui réussit, ce qui échoue et ce que cela signifie en mots simples, puis ce qui n'est pas couvert.
