-- GORETROC : annonces « Je cherche » et alertes de recherche

-- 1. nouveau type d'annonce « Recherche » (Je cherche)
alter table public.gt_ads drop constraint gt_ads_ad_type_check;
alter table public.gt_ads add constraint gt_ads_ad_type_check
  check (ad_type in ('Echange','Don','Service','Recherche'));

-- 2. alertes de recherche (10 maximum par membre)
create table public.gt_search_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.gt_profiles(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  q text not null default '' check (char_length(q) <= 80),
  category text check (category is null or category in ('Maison','Électronique','Vêtements','Jardin','Sport','Loisirs','Véhicules','Services','Autres')),
  ad_type text check (ad_type is null or ad_type in ('Echange','Don','Service','Recherche')),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  radius_km int check (radius_km is null or radius_km between 1 and 200),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index gt_search_alerts_user_idx on public.gt_search_alerts (user_id);

create or replace function public.gt_alerts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.created_at := now();
    new.last_seen_at := now();
    if (select count(*) from public.gt_search_alerts where user_id = new.user_id) >= 10 then
      raise exception 'Tu as déjà 10 alertes : supprime-en une pour en créer une nouvelle.';
    end if;
  else
    new.user_id := old.user_id; new.created_at := old.created_at;
  end if;
  return new;
end $$;
revoke all on function public.gt_alerts_guard() from public, anon, authenticated;
create trigger gt_alerts_guard before insert or update on public.gt_search_alerts
  for each row execute function public.gt_alerts_guard();

alter table public.gt_search_alerts enable row level security;
create policy gt_alerts_select on public.gt_search_alerts for select to authenticated using (user_id = auth.uid());
create policy gt_alerts_insert on public.gt_search_alerts for insert to authenticated with check (exists (select 1 from public.gt_profiles p where p.id = auth.uid()));
create policy gt_alerts_update on public.gt_search_alerts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy gt_alerts_delete on public.gt_search_alerts for delete to authenticated using (user_id = auth.uid());
revoke all on public.gt_search_alerts from anon;
grant select, insert, update, delete on public.gt_search_alerts to authenticated;

-- État de l'objet (informations clés de la fiche)
alter table public.gt_ads add column if not exists item_condition text
  check (item_condition is null or item_condition in ('Neuf','Très bon état','Bon état','Usé'));
