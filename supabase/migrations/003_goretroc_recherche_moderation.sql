-- GORETROC : recherche sans accents côté serveur, « autour de moi », modération, messages en temps réel.

-- Texte normalisé (minuscules, sans accents)
create or replace function private.gt_norm(t text)
returns text language sql immutable set search_path = '' as $$
  select lower(translate(coalesce(t, ''),
    'ÀÂÄÁÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÇÑŸàâäáãéèêëíìîïóòôöõúùûüçñÿ',
    'AAAAAEEEEIIIIOOOOOUUUUCNYaaaaaeeeeiiiiooooouuuucny'))
$$;

alter table public.gt_ads add column if not exists search text;
create or replace function private.gt_ads_search()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.search := private.gt_norm(new.title || ' ' || new.description || ' ' || new.city || ' ' || coalesce(new.wanted, '') || ' ' || new.category);
  return new;
end $$;
create trigger gt_ads_search before insert or update on public.gt_ads
  for each row execute function private.gt_ads_search();
update public.gt_ads set search = private.gt_norm(title || ' ' || description || ' ' || city || ' ' || coalesce(wanted, '') || ' ' || category);
create index if not exists gt_ads_geo_idx on public.gt_ads (lat, lng) where status = 'active';

-- Recherche : texte, type, catégorie et rayon autour d'un point (annonces actives seulement)
create or replace function public.gt_rechercher(
  p_q text default null, p_type text default null, p_categorie text default null,
  p_lat double precision default null, p_lng double precision default null, p_rayon_km double precision default null)
returns setof public.gt_ads language sql stable security definer set search_path = '' as $$
  select a.* from public.gt_ads a
  where a.status = 'active'
    and (p_type is null or a.ad_type = p_type)
    and (p_categorie is null or a.category = p_categorie)
    and (coalesce(trim(p_q), '') = '' or a.search like '%' || private.gt_norm(trim(p_q)) || '%')
    and (p_lat is null or p_lng is null or p_rayon_km is null or (
      a.lat is not null and a.lng is not null and
      6371 * 2 * asin(sqrt(power(sin(radians(a.lat - p_lat) / 2), 2)
        + cos(radians(p_lat)) * cos(radians(a.lat)) * power(sin(radians(a.lng - p_lng) / 2), 2))) <= p_rayon_km))
  order by a.created_at desc
$$;
revoke all on function public.gt_rechercher(text, text, text, double precision, double precision, double precision) from public;
grant execute on function public.gt_rechercher(text, text, text, double precision, double precision, double precision) to anon, authenticated;

-- ============ Modération ============
create table if not exists public.gt_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.gt_admins enable row level security; -- aucune règle : invisible depuis l'app

create or replace function private.gt_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.gt_admins where user_id = auth.uid())
$$;

-- La modération peut remettre en ligne une annonce masquée
create or replace function private.gt_ads_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or private.gt_is_admin() then new.updated_at := now(); return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'active'; new.created_at := now();
  else
    new.user_id := old.user_id; new.created_at := old.created_at;
    if old.status = 'paused' and new.status = 'active' then new.status := old.status; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.gt_suis_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.gt_is_admin()
$$;

create or replace function public.gt_admin_signalements()
returns table (id uuid, cree_le timestamptz, motif text, details text, statut text,
               annonce_id uuid, annonce_titre text, annonce_statut text,
               membre_id uuid, membre_nom text, auteur_nom text, nb_signalements bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.gt_is_admin() then raise exception 'Réservé à la modération'; end if;
  return query
  select r.id, r.created_at, r.reason, r.details, r.status,
         r.ad_id, a.title, a.status,
         coalesce(r.reported_user_id, a.user_id), pm.username, pr.username,
         (select count(*) from public.gt_reports r2 where r2.ad_id = r.ad_id and r.ad_id is not null)
  from public.gt_reports r
  left join public.gt_ads a on a.id = r.ad_id
  left join public.gt_profiles pm on pm.id = coalesce(r.reported_user_id, a.user_id)
  left join public.gt_profiles pr on pr.id = r.reporter_id
  where r.status in ('pending', 'reviewing')
  order by r.created_at asc;
end $$;

-- p_action : 'masquer' (annonce masquée), 'supprimer' (annonce retirée), 'retablir' (annonce remise en ligne), 'classer' (rien à faire)
create or replace function public.gt_admin_decider(p_signalement uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.gt_reports;
begin
  if not private.gt_is_admin() then raise exception 'Réservé à la modération'; end if;
  select * into r from public.gt_reports where id = p_signalement;
  if r.id is null then raise exception 'Signalement introuvable'; end if;
  if p_action = 'masquer' and r.ad_id is not null then
    update public.gt_ads set status = 'paused' where id = r.ad_id;
  elsif p_action = 'supprimer' and r.ad_id is not null then
    update public.gt_ads set status = 'removed' where id = r.ad_id;
  elsif p_action = 'retablir' and r.ad_id is not null then
    update public.gt_ads set status = 'active' where id = r.ad_id;
  elsif p_action <> 'classer' then
    raise exception 'Action inconnue';
  end if;
  -- tous les signalements ouverts de la même annonce (ou du même membre) sont traités ensemble
  update public.gt_reports set status = case when p_action in ('retablir','classer') then 'rejected' else 'resolved' end
  where status in ('pending','reviewing')
    and (id = r.id or (r.ad_id is not null and ad_id = r.ad_id));
end $$;

revoke all on function public.gt_suis_admin() from public, anon;
grant execute on function public.gt_suis_admin() to authenticated;
revoke all on function public.gt_admin_signalements() from public, anon;
grant execute on function public.gt_admin_signalements() to authenticated;
revoke all on function public.gt_admin_decider(uuid, text) from public, anon;
grant execute on function public.gt_admin_decider(uuid, text) to authenticated;

-- ============ Messages instantanés ============
alter publication supabase_realtime add table public.gt_messages;

-- La modération voit aussi les annonces masquées
create policy "gt moderation voit toutes les annonces" on public.gt_ads for select to authenticated using (private.gt_is_admin());
create policy "gt moderation voit toutes les photos" on public.gt_ad_photos for select to authenticated using (private.gt_is_admin());
