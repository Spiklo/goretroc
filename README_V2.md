# GORETROC V2 — socle technique

Cette archive conserve la V1 et ajoute un premier socle de préparation à la plateforme nationale Supabase.

## Contenu ajouté

- `supabase/migrations/001_initial_schema.sql` : schéma PostgreSQL initial, rôles, politiques RLS, tables métier et journaux.
- `docs/ADMINISTRATION.md` : périmètre de l'espace administrateur et règles d'exploitation.
- `docs/MISE_EN_PLACE_SUPABASE.md` : procédure de création d'un projet Supabase dédié.
- `.env.example` : emplacement des deux paramètres publics nécessaires au client web.

## État

Il s'agit du socle backend et de son plan d'exploitation, pas encore d'une application nationale connectée ni d'une mise en production. La V1 front-end est conservée à l'identique dans cette archive. Les écrans V2, les fonctions serveur, les politiques Storage, les tests d'intégration et le branchement du client Supabase restent à réaliser et valider avant ouverture publique.

## Sécurité

Créer un projet Supabase distinct de celui de l'autre application. Ne jamais placer la clé `service_role` dans le navigateur ou dans un fichier distribué. Les actions d'administration doivent être exécutées avec les droits du rôle correspondant et consignées.


## Identité visuelle GORETROC
L’icône néon validée est intégrée aux formats PWA 192×192 et 512×512. Le nom GORETROC dans l’en-tête bénéficie d’une animation lumineuse CSS (halo et reflet), avec respect du réglage système de réduction des animations. Le fichier source de l’icône est conservé dans `icons/goretroc-icon-master.png`.
