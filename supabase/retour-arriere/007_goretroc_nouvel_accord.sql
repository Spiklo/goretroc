-- Retour en arrière de 007 : remet la version de 005.
-- Aucune donnée n'est perdue : les accords déjà enregistrés restent.
-- Retirer d'abord l'écran « Nos conditions ont changé » de l'app, sinon les
-- membres concernés resteraient bloqués dessus.
create or replace function private.gt_profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') in ('authenticated','anon') then
    new.id := old.id; new.terms_version := old.terms_version;
    new.terms_accepted_at := old.terms_accepted_at; new.created_at := old.created_at;
    new.referred_by := old.referred_by;
  end if;
  return new;
end $$;
