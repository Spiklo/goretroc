-- Essai de 007 dans une transaction ANNULÉE : rien n'est gardé dans la base.
-- Il se sert d'un membre existant sans afficher aucune de ses données.
-- Résultat attendu : « ESSAI 007 REUSSI ». Sinon, une erreur dit quel point échoue.
begin;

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

create temp table essai_007 on commit drop as
  select id, username, account_type, created_at from public.gt_profiles order by created_at limit 1;
grant select on essai_007 to authenticated;
select set_config('request.jwt.claims',
  json_build_object('role', 'authenticated', 'sub', (select id from essai_007))::text, true) is not null as membre_choisi;
set local role authenticated;

do $$
declare m record; p record;
begin
  select * into m from pg_temp.essai_007;
  if m.id is null then raise exception 'ESSAI 007 : aucun membre dans la base'; end if;

  -- 1. le nouvel accord par gt_join est enregistré, et rien d'autre ne change
  perform public.gt_join(m.username, '2099-01-01', m.account_type, null);
  select username, account_type, terms_version, terms_accepted_at, created_at into p from public.gt_profiles where id = m.id;
  if p.terms_version <> '2099-01-01' or p.terms_accepted_at <> now() then raise exception 'ESSAI 007 : accord non enregistré'; end if;
  if p.username <> m.username or p.account_type <> m.account_type or p.created_at <> m.created_at then
    raise exception 'ESSAI 007 : le profil a changé';
  end if;

  -- 2. la modification directe reste sans effet
  update public.gt_profiles set terms_version = '2100-01-01', terms_accepted_at = now() - interval '1 year' where id = m.id;
  select terms_version, terms_accepted_at into p from public.gt_profiles where id = m.id;
  if p.terms_version <> '2099-01-01' or p.terms_accepted_at <> now() then raise exception 'ESSAI 007 : falsification possible'; end if;
end $$;

select 'ESSAI 007 REUSSI' as resultat;
rollback;
