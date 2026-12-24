-- GORETROC : enregistrer le nouvel accord d'un membre quand les conditions changent.
--
-- Pourquoi : gt_profiles_guard empêche un membre de modifier lui-même sa version
-- acceptée. Elle se fiait au rôle de la connexion, qui reste « authenticated »
-- même pendant gt_join : l'accord donné par la voie officielle était donc annulé
-- lui aussi, sans message d'erreur.
-- Maintenant, elle regarde qui exécute vraiment la modification : le membre en
-- direct (toujours bloqué) ou la fonction gt_join (autorisée).
--
-- À appliquer AVANT de publier l'écran « Nos conditions ont changé ».
-- Essai annulé : supabase/essais/007_essai_annule.sql
-- Retour en arrière : supabase/retour-arriere/007_goretroc_nouvel_accord.sql
create or replace function private.gt_profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated','anon') then
    new.id := old.id; new.terms_version := old.terms_version;
    new.terms_accepted_at := old.terms_accepted_at; new.created_at := old.created_at;
    new.referred_by := old.referred_by;
  end if;
  return new;
end $$;
