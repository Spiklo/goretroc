---
name: deboguer
description: Trouver la vraie cause d'une panne puis la corriger, sans essais au hasard. À utiliser pour « ça ne marche pas », « j'ai une erreur », un écran blanc, une capture d'erreur ou un test qui échoue.
argument-hint: "[ce qui ne marche pas]"
---

# Déboguer

Problème : $ARGUMENTS

1. **Recueillir les faits** : message exact, écran, appareil, depuis quand, ce qui a changé. Demander une capture si le message manque.
2. **Reproduire** la panne. Si c'est impossible, le dire et chercher des preuves dans les journaux, sans deviner.
3. **Chercher la cause** : lire l'erreur en entier, regarder les derniers changements (`git log`, `git diff`), puis réduire la zone suspecte. Poser une hypothèse à la fois et la vérifier.
4. **Expliquer la cause** en une phrase simple avant de corriger. Une correction dont on ne connaît pas la cause n'est pas une correction.
5. **Écrire un test qui échoue** à cause de la panne, corriger le minimum, puis vérifier que le test passe.
6. **Chercher le même défaut ailleurs** dans le projet, et le signaler.

## Pistes fréquentes dans ces projets
- Une liste vide sans message d'erreur : souvent une règle d'accès Supabase (RLS) qui cache les lignes.
- « permission denied » : un droit manquant sur la table ou une colonne, différent de la RLS.
- Ça marche sur une app mais pas l'autre : versions d'Expo différentes, ou base partagée modifiée pour l'autre app.
- Un secret réseau ou une connexion ajoutés récemment : ils ne sont pris en compte que dans une nouvelle session.

## Règles
- Après trois corrections ratées, s'arrêter, annuler les essais et faire le point.
- Ne jamais masquer une erreur pour la faire disparaître, ni désactiver une sécurité.

## Compte rendu
Cause, correction, preuve que c'est réparé, et comment éviter que cela revienne.
