#!/usr/bin/env python3
"""Garde-fou de l'atelier : Claude Code le lance avant chaque commande et chaque écriture.

Trois réponses possibles : rien (l'action continue), « ask » (Claude demande
l'accord) ou « deny » (l'action est refusée).
"""
import base64
import json
import os
import re
import shlex
import subprocess
import sys

# Dossiers fabriqués automatiquement : les effacer est sans danger.
JETABLES = {"node_modules", "dist", "build", ".expo", "test-results", "playwright-report", ".playwright-mcp", "__pycache__"}
PRINCIPALES = {"main", "master", "app-iphone"}  # y envoyer du code le publie
SHELLS = {"bash", "sh", "zsh", "dash"}

SECRETS = {
    "clé privée": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "clé secrète Supabase": r"\bsb_secret_[\w-]{16,}",
    "jeton Supabase": r"\bsbp_[a-z0-9_]{20,}",
    "clé secrète Stripe": r"\b(?:sk|rk)_(?:live|test)_\w{16,}|\bwhsec_\w{16,}",
    "clé Anthropic": r"\bsk-ant-[\w-]{20,}",
    "clé OpenAI": r"\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{32,}",
    "jeton GitHub": r"\bgh[pousr]_\w{30,}|\bgithub_pat_\w{30,}",
    "clé Google": r"\bAIza[\w-]{35}",
    "clé AWS": r"\bAKIA[A-Z0-9]{16}\b",
    "jeton Slack": r"\bxox[abprs]-[\w-]{20,}",
}
JWT = r"\beyJ[\w-]{10,}\.(eyJ[\w-]{10,})\.[\w-]{10,}"
FICHIER_SECRET = re.compile(r"(^|/)(\.env(\.(?!example$)[^/]*)?|credentials\.json|[^/]*\.(pem|key|p8|p12|jks|keystore|mobileprovision))$")
SQL_DANGER = re.compile(r"\b(drop\s+(table|schema|database)|truncate)\b|\bdelete\s+from\s+[\w.\"]+\s*(;|$)", re.I)


class Decision(Exception):
    def __init__(self, choix, raison):
        super().__init__(raison)
        self.choix, self.raison = choix, raison


def refuser(raison):
    raise Decision("deny", raison)


def secret_dans(texte):
    for nom, motif in SECRETS.items():
        if re.search(motif, texte):
            return nom
    for m in re.finditer(JWT, texte):
        corps = m.group(1)
        try:
            role = json.loads(base64.urlsafe_b64decode(corps + "=" * (-len(corps) % 4))).get("role")
        except Exception:
            continue
        if role == "service_role":
            return "clé Supabase service_role"
    return None


def git(dossier, *args):
    r = subprocess.run(["git", "-C", dossier, *args], capture_output=True, text=True, errors="replace", timeout=20)
    return r.stdout if r.returncode == 0 else ""


def controler_depot(dossier):
    """Avant un commit ou un envoi : cherche des secrets dans ce qui va partir."""
    fichiers = [l for l in git(dossier, "ls-files", "--others", "--exclude-standard", "--full-name").splitlines()]
    prets = git(dossier, "diff", "HEAD", "--name-only", "--diff-filter=d").splitlines()
    partis = git(dossier, "log", "HEAD", "--not", "--remotes", "--name-only", "--format=", "--diff-filter=d").splitlines()
    for nom in fichiers + prets + partis:
        if FICHIER_SECRET.search(nom):
            refuser(f"Le fichier « {nom} » contient sans doute des secrets : il ne doit pas être publié.")
    texte = git(dossier, "diff", "HEAD") + git(dossier, "log", "-p", "HEAD", "--not", "--remotes")
    racine = git(dossier, "rev-parse", "--show-toplevel").strip() or dossier
    for nom in fichiers:
        chemin = os.path.join(racine, nom)
        if os.path.isfile(chemin) and os.path.getsize(chemin) < 2_000_000:
            with open(chemin, errors="replace") as f:
                texte += f.read()
    ajouts = "\n".join(l for l in texte.splitlines() if not l.startswith("-") or l.startswith("-----BEGIN"))
    trouve = secret_dans(ajouts)
    if trouve:
        refuser(f"Une {trouve} se trouve dans les fichiers à publier. Retire-la d'abord.")


def controler_rm(args):
    recursif = any(a in ("--recursive", "--dir") or re.fullmatch(r"-[a-zA-Z]*[rR][a-zA-Z]*", a) for a in args)
    if not recursif:
        return
    cibles = [a for a in args if not a.startswith("-")]
    for c in cibles:
        propre = c.rstrip("/")
        jetable = os.path.basename(propre) in JETABLES
        temporaire = re.fullmatch(r"/tmp/[\w.-]+(/[\w.-]+)*", propre) is not None
        if ".." in propre.split("/") or not (jetable or temporaire):
            refuser(f"Effacement d'un dossier entier bloqué ({c}). Demande à la propriétaire de le faire elle-même.")
    if not cibles:
        refuser("Effacement en série bloqué : la cible n'est pas visible.")


def controler_git(args, dossier):
    while args and args[0].startswith("-"):
        if args[0] == "-C" and len(args) > 1:
            dossier = os.path.join(dossier, args[1])
        args = args[2:] if args[0] in ("-C", "-c", "--git-dir", "--work-tree") else args[1:]
    if not args:
        return
    action, reste = args[0], args[1:]
    if action == "push":
        for a in reste:
            if a.startswith("--force") or a in ("--mirror", "--delete", "--prune") or re.fullmatch(r"-[a-zA-Z]*[fd][a-zA-Z]*", a) or a.startswith(("+", ":")):
                refuser("Envoi forcé ou suppression sur GitHub bloqué : cela peut effacer du travail.")
        cibles = [a for a in reste if not a.startswith("-")][1:]
        branche = git(dossier, "rev-parse", "--abbrev-ref", "HEAD").strip()
        noms = [branche if c == "HEAD" else c.split(":")[-1].removeprefix("refs/heads/") for c in cibles] or [branche]
        if PRINCIPALES & set(noms) or "--all" in reste:
            refuser("Envoi direct sur une branche publiée bloqué : passe par une branche et une proposition.")
        controler_depot(dossier)
    elif action == "commit":
        controler_depot(dossier)
    elif (action == "reset" and "--hard" in reste) or (action == "clean" and any(re.fullmatch(r"-[a-zA-Z]*f[a-zA-Z]*|--force", a) for a in reste)) or (action == "branch" and "-D" in reste):
        raise Decision("ask", f"« git {action} » peut effacer du travail non enregistré. Confirmes-tu ?")


def decouper(commande):
    lecteur = shlex.shlex(commande, posix=True, punctuation_chars=";()|&\n")
    lecteur.whitespace, lecteur.commenters, lecteur.whitespace_split = " \t\r", "", True
    morceau, morceaux = [], []
    for mot in lecteur:
        if mot and set(mot) <= set(";()|&\n"):
            morceaux.append(morceau)
            morceau = []
        else:
            morceau.append(mot)
    return morceaux + [morceau]


def sans_textes(commande):
    """Retire les textes « <<FIN ... FIN », sauf ceux qu'un shell va exécuter."""
    def remplacer(m):
        shell = re.search(r"\b(bash|sh|zsh|dash|psql)\b[^\n|;&]*$", commande[: m.start()])
        return m.group(0) if shell else "\n"
    return re.sub(r"<<-?\s*(['\"]?)(\w+)\1[^\n]*\n.*?\n\s*\2(?=\n|$)", remplacer, commande, flags=re.S)


def controler_commande(commande, dossier, niveau=0):
    if niveau > 5:
        refuser("Commande trop imbriquée pour être vérifiée.")
    commande = sans_textes(commande.replace("\\\n", " "))
    if re.search(r"\b(psql|supabase)\b", commande) and SQL_DANGER.search(commande):
        refuser("Commande qui efface des données de la base bloquée.")
    try:
        morceaux = decouper(commande)
    except ValueError:
        if re.search(r"\brm\s+(-\S+\s+)*-\S*[rR]|push\s.*(--force|-f\b)|-delete\b", commande):
            refuser("Commande illisible qui semble dangereuse : bloquée par prudence.")
        return
    for mots in morceaux:
        for mot in mots:  # commandes cachées dans $( ) ou ` `
            for interne in re.findall(r"\$\((.*)\)|`([^`]*)`", mot, flags=re.S):
                controler_commande(interne[0] or interne[1], dossier, niveau + 1)
        while mots and (re.fullmatch(r"\w+=.*", mots[0], flags=re.S) or os.path.basename(mots[0]) in {"sudo", "env", "command", "exec", "nohup", "time", "then", "do", "else", "{", "!", "$"}):
            mots = mots[1:]
        if not mots:
            continue
        nom, args = os.path.basename(mots[0]), mots[1:]
        if nom == "cd" and args:
            dossier = os.path.join(dossier, os.path.expanduser(args[0]))
        elif nom == "rm":
            controler_rm(args)
        elif nom == "git":
            controler_git(args, dossier)
        elif nom == "eval":
            controler_commande(" ".join(args), dossier, niveau + 1)
        elif nom in SHELLS:
            for i, a in enumerate(args[:-1]):
                if re.fullmatch(r"-[a-z]*c", a):
                    controler_commande(args[i + 1], dossier, niveau + 1)
        elif nom in ("find", "xargs"):
            if "-delete" in args:
                refuser("Effacement en série avec « find -delete » bloqué.")
            for i, a in enumerate(args):
                if os.path.basename(a) == "rm":
                    controler_rm([x for x in args[i + 1:] if x.startswith("-")])
        elif "supabase" in (nom, *args[:2]) and re.search(r"\bdb reset\b", " ".join(mots)):
            refuser("« supabase db reset » efface toute la base : bloqué.")
        elif nom in ("shred", "dd", "mkfs"):
            refuser(f"La commande « {nom} » peut détruire des données : bloquée.")


def controler(evenement):
    outil, entree = evenement["tool_name"], evenement.get("tool_input") or {}
    dossier = evenement.get("cwd") or os.getcwd()
    if outil == "Bash":
        commande = entree.get("command") or ""
        trouve = secret_dans(commande)
        if trouve:
            refuser(f"Une {trouve} est écrite dans la commande. Range-la dans les Secrets réseau.")
        controler_commande(commande, dossier)
        return
    chemin = entree.get("file_path") or entree.get("notebook_path") or ""
    nouveau = json.dumps([entree.get(k) for k in ("content", "new_string", "new_source", "edits")], ensure_ascii=False)
    trouve = secret_dans(nouveau)
    if trouve and not re.search(r"(^|/)\.env(\.(?!example$)[^/]*)?$", chemin):
        refuser(f"Une {trouve} allait être écrite dans « {os.path.basename(chemin)} ». Range-la dans les Secrets réseau.")
    if re.search(r"(^|/)\.claude/(settings[^/]*\.json$|hooks/)", chemin):
        raise Decision("ask", "Claude veut modifier ses propres garde-fous. Confirmes-tu ?")


def main():
    try:
        controler(json.load(sys.stdin))
    except Decision as d:
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": d.choix,
            "permissionDecisionReason": "Garde-fou de l'atelier : " + d.raison,
        }}, ensure_ascii=False))
    except Exception as e:  # panne du garde-fou : on bloque par prudence
        print(f"Garde-fou en panne, action bloquée par prudence ({type(e).__name__}).", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
