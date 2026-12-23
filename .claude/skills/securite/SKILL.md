---
name: securite
description: Contrôler la sécurité d'un projet ou d'un changement - secrets exposés, règles d'accès Supabase, données privées des membres, paiements. À utiliser pour « vérifie la sécurité », avant une mise en ligne, ou dès qu'on touche aux comptes, à la base ou aux paiements.
argument-hint: "[projet ou changement à contrôler]"
---

# Contrôler la sécurité

À contrôler : $ARGUMENTS

Ce contrôle est en lecture seule. Présenter les problèmes d'abord, corriger seulement après accord.

## 1. Secrets
Lancer `python3 ${CLAUDE_SKILL_DIR}/chercher_secrets.py <dossier du projet>` : il cherche dans les fichiers et dans tout l'historique, sans afficher les valeurs. Un secret trouvé doit être **remplacé** chez son fournisseur : l'effacer du code ne suffit pas.

## 2. Base Supabase
Exécuter chaque requête de `${CLAUDE_SKILL_DIR}/controle_base.sql` avec `supabase-lecture`. Pour chaque résultat, se demander :
- Un membre connecté peut-il lire une information privée d'un autre ? La RLS choisit les **lignes**, pas les **colonnes** : une ligne visible montre toutes ses colonnes autorisées.
- Un membre peut-il modifier un champ réservé : statut Premium, modération, propriétaire ?
- Une fonction `SECURITY DEFINER` vérifie-t-elle elle-même qui l'appelle ?
- Peut-on contourner une étape en appelant la base directement, sans passer par l'app ?

## 3. Code
- Les saisies sont vérifiées côté serveur, et pas seulement dans l'app.
- Un texte écrit par un membre est affiché comme du texte, jamais comme du code.
- Un paiement est confirmé par Stripe avec une signature vérifiée, jamais par l'app.
- Aucune donnée personnelle dans les journaux ou les adresses web.

## 4. Compte rendu
Classer en 🔴 à corriger maintenant, 🟠 à améliorer, 🟢 vérifié. Pour chaque problème : qui peut faire quoi, avec quel effet, et la correction proposée. Séparer ce qui est **prouvé** de ce qui est **supposé**, et dire ce qui n'a pas été contrôlé. Ne jamais écrire qu'un projet est « sûr à 100 % ».

## Avant de corriger la base
Vérifier l'usage dans Échangeo **et** GORETROC, essayer dans une transaction annulée, écrire le retour en arrière, puis demander l'accord.
