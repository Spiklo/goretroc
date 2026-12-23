---
name: developper
description: Créer ou modifier une fonction dans une app ou un site, du besoin jusqu'à la proposition sur GitHub. À utiliser pour « ajoute », « crée », « change » ou « améliore » du code.
argument-hint: "[ce que tu veux ajouter ou changer]"
---

# Développer une fonction

Demande : $ARGUMENTS

1. **Comprendre.** Reformuler le besoin en une phrase, avec le résultat visible attendu. Poser une question seulement si la réponse change le travail.
2. **Lire avant d'écrire.** Repérer les fichiers concernés, les versions dans `package.json` et ce qui dépend du code à changer. Les projets n'utilisent pas tous la même version d'Expo : ne jamais recopier une solution de l'un à l'autre sans vérifier.
3. **Vérifier la documentation** avec Context7, pour la version exacte du projet.
4. **Présenter le plan** en quelques lignes : fichiers touchés, risques, retour en arrière. Attendre l'accord si le projet existait déjà.
5. **Écrire sur une branche**, le plus petit changement qui répond au besoin. Garder le style du projet. Ne pas ajouter de bibliothèque si le projet sait déjà faire.
6. **Tester** avec la skill `tester`. Appliquer aussi `securite` si le changement touche les comptes, les paiements, la base ou les données des membres.
7. **Proposer** le changement sur GitHub avec une description simple.

## À ne pas oublier
- Prévoir les cas vides, lents et en erreur, pas seulement le cas idéal.
- Écrire les textes affichés en français, avec des boutons assez grands pour le pouce.
- Changer la structure d'une base demande un accord explicite et un retour en arrière écrit.

## Compte rendu
Ce qui change pour l'utilisateur, ce qui a été testé, ce qui ne l'a pas été, puis l'action attendue.
