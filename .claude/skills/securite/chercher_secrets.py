#!/usr/bin/env python3
"""Cherche des secrets dans les fichiers et tout l'historique d'un projet Git, sans afficher leur valeur."""
import os
import subprocess
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "hooks"))
from garde import FICHIER_SECRET, secret_dans  # noqa: E402


def git(dossier, *args):
    return subprocess.run(["git", "-C", dossier, *args], capture_output=True, check=True).stdout


def main():
    dossier = sys.argv[1] if len(sys.argv) > 1 else "."
    try:
        if git(dossier, "rev-parse", "--is-shallow-repository").strip() == b"true":
            print("Attention : historique incomplet. Lance d'abord « git fetch --unshallow ».")
        objets = git(dossier, "rev-list", "--all", "--objects").decode("utf8", "replace").splitlines()
        versions = git(dossier, "rev-list", "--all", "--count").decode().strip()
    except subprocess.CalledProcessError:
        sys.exit(f"« {dossier} » n'est pas un projet Git lisible.")
    trouves = set()
    for ligne in objets:
        identifiant, _, nom = ligne.partition(" ")
        if not nom or git(dossier, "cat-file", "-t", identifiant).strip() != b"blob":
            continue
        if FICHIER_SECRET.search(nom):
            trouves.add((nom, "fichier sensible"))
        contenu = git(dossier, "cat-file", "blob", identifiant)
        if b"\0" not in contenu[:8000]:
            secret = secret_dans(contenu.decode("utf8", "replace"))
            if secret:
                trouves.add((nom, secret))
    racine = git(dossier, "rev-parse", "--show-toplevel").decode().strip()
    for nom in git(dossier, "-c", "core.quotepath=off", "ls-files", "-m", "-o", "--exclude-standard", "--full-name").decode().splitlines():
        chemin = os.path.join(racine, nom)
        if os.path.isfile(chemin):
            if FICHIER_SECRET.search(nom):
                trouves.add((nom, "fichier sensible"))
            with open(chemin, errors="replace") as f:
                secret = secret_dans(f.read())
            if secret:
                trouves.add((nom, secret))
    for nom, quoi in sorted(trouves):
        print(f"À vérifier : {nom} ({quoi})")
    print(f"{versions} versions examinées, {len(trouves)} alerte(s).")
    sys.exit(1 if trouves else 0)


if __name__ == "__main__":
    main()
