-- GORETROC : tables séparées d'Échangeo (préfixe gt_) dans le projet Supabase partagé.
create schema if not exists private;

-- ============ Profils ============
create table public.gt_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 30),
  city text check (city is null or char_length(city) <= 80),
  account_type text not null default 'particulier' check (account_type in ('particulier','professionnel')),
  avatar_url text,
  terms_version text not null,
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index gt_profiles_username_uq on public.gt_profiles (lower(username));

-- Pseudo unique : ajoute un numéro si déjà pris
create or replace function private.gt_unique_username(base text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare cand text := left(coalesce(nullif(trim(base), ''), 'Membre'), 26); b text := cand; n int := 1;
begin
  while exists (select 1 from public.gt_profiles p where lower(p.username) = lower(cand)) loop
    n := n + 1; cand := b || n::text;
  end loop;
  return cand;
end $$;

-- Inscription depuis GORETROC : profil créé seulement si les CGU sont acceptées
create or replace function private.gt_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'app', '') <> 'goretroc' then return new; end if;
  if coalesce(new.raw_user_meta_data ->> 'terms_version', '') = '' then
    raise exception 'Les conditions générales doivent être acceptées';
  end if;
  insert into public.gt_profiles (id, username, account_type, terms_version)
  values (
    new.id,
    private.gt_unique_username(new.raw_user_meta_data ->> 'username'),
    case when new.raw_user_meta_data ->> 'account_type' = 'professionnel' then 'professionnel' else 'particulier' end,
    new.raw_user_meta_data ->> 'terms_version'
  );
  return new;
end $$;
create trigger gt_on_auth_user_created after insert on auth.users
  for each row execute function private.gt_handle_new_user();

-- Échangeo ne crée plus de profil Échangeo pour une inscription faite depuis GORETROC
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  base text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  candidate text := base;
  n int := 1;
begin
  if coalesce(new.raw_user_meta_data ->> 'app', '') = 'goretroc' then
    return new;
  end if;
  if candidate is not null then
    while exists (select 1 from public.profiles p where lower(p.username) = lower(candidate)) loop
      n := n + 1;
      candidate := base || n::text;
    end loop;
  end if;
  insert into public.profiles (id, username, full_name)
  values (new.id, candidate, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$function$;

-- Membre Échangeo qui ouvre GORETROC : il rejoint GORETROC en acceptant les CGU
create or replace function public.gt_join(p_username text, p_terms_version text, p_account_type text default 'particulier')
returns public.gt_profiles language plpgsql security definer set search_path = '' as $$
declare r public.gt_profiles;
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if coalesce(trim(p_terms_version), '') = '' then raise exception 'Les conditions générales doivent être acceptées'; end if;
  insert into public.gt_profiles (id, username, account_type, terms_version)
  values (auth.uid(), private.gt_unique_username(p_username),
          case when p_account_type = 'professionnel' then 'professionnel' else 'particulier' end, p_terms_version)
  on conflict (id) do update set terms_version = excluded.terms_version, terms_accepted_at = now()
  returning * into r;
  return r;
end $$;

-- Empêche de modifier les champs d'acceptation des CGU depuis l'app
create or replace function private.gt_profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') in ('authenticated','anon') then
    new.id := old.id; new.terms_version := old.terms_version;
    new.terms_accepted_at := old.terms_accepted_at; new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger gt_profiles_guard before update on public.gt_profiles
  for each row execute function private.gt_profiles_guard();

-- ============ Annonces ============
create table public.gt_ads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gt_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 10 and 2000),
  category text not null check (category in ('Maison','Électronique','Vêtements','Jardin','Sport','Loisirs','Véhicules','Services','Autres')),
  ad_type text not null check (ad_type in ('Echange','Don','Service')),
  wanted text check (wanted is null or char_length(wanted) <= 300),
  city text not null check (char_length(city) between 2 and 80),
  postal_code text check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  lat double precision, lng double precision,
  status text not null default 'active' check (status in ('active','paused','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gt_ads_active_idx on public.gt_ads (status, created_at desc);
create index gt_ads_user_idx on public.gt_ads (user_id);

create or replace function private.gt_ads_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then new.updated_at := now(); return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'active'; new.created_at := now();
  else
    new.user_id := old.user_id; new.created_at := old.created_at;
    -- une annonce masquée par la modération ne peut pas être réactivée par son auteur
    if old.status = 'paused' and new.status = 'active' then new.status := old.status; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger gt_ads_guard before insert or update on public.gt_ads
  for each row execute function private.gt_ads_guard();

create table public.gt_ad_photos (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid not null references public.gt_ads(id) on delete cascade,
  url text not null,
  position int not null default 1,
  created_at timestamptz not null default now()
);
create index gt_ad_photos_ad_idx on public.gt_ad_photos (ad_id);

create or replace function private.gt_photos_limit()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.gt_ad_photos where ad_id = new.ad_id) >= 3 then
    raise exception 'Trois photos maximum par annonce';
  end if;
  return new;
end $$;
create trigger gt_photos_limit before insert on public.gt_ad_photos
  for each row execute function private.gt_photos_limit();

-- ============ Favoris ============
create table public.gt_favorites (
  user_id uuid not null references public.gt_profiles(id) on delete cascade,
  ad_id uuid not null references public.gt_ads(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, ad_id)
);

-- ============ Blocages ============
create table public.gt_user_blocks (
  blocker_id uuid not null references public.gt_profiles(id) on delete cascade,
  blocked_id uuid not null references public.gt_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create or replace function private.gt_is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.gt_user_blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

-- ============ Messagerie ============
create table public.gt_conversations (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid references public.gt_ads(id) on delete set null,
  buyer_id uuid not null references public.gt_profiles(id) on delete cascade,
  seller_id uuid not null references public.gt_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (ad_id, buyer_id)
);
create table public.gt_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.gt_conversations(id) on delete cascade,
  sender_id uuid not null references public.gt_profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index gt_messages_conv_idx on public.gt_messages (conversation_id, created_at);

-- ============ Signalements ============
create table public.gt_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.gt_profiles(id) on delete cascade,
  reported_user_id uuid references public.gt_profiles(id) on delete set null,
  ad_id uuid references public.gt_ads(id) on delete set null,
  reason text not null check (char_length(reason) between 2 and 80),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending','reviewing','resolved','rejected')),
  created_at timestamptz not null default now()
);
-- 3 signalements distincts : l'annonce est masquée en attendant la modération
create or replace function private.gt_auto_hide()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.ad_id is not null and (select count(distinct reporter_id) from public.gt_reports
      where ad_id = new.ad_id and status in ('pending','reviewing')) >= 3 then
    update public.gt_ads set status = 'paused' where id = new.ad_id and status = 'active';
  end if;
  return new;
end $$;
create trigger gt_auto_hide after insert on public.gt_reports
  for each row execute function private.gt_auto_hide();

-- ============ Notifications (réglages, préparés pour l'étape 4) ============
create table public.gt_notification_settings (
  user_id uuid primary key references public.gt_profiles(id) on delete cascade,
  on_message boolean not null default true,
  on_nearby boolean not null default true,
  on_favorite boolean not null default true,
  by_push boolean not null default true,
  city text,
  updated_at timestamptz not null default now()
);
create table public.gt_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.gt_profiles(id) on delete cascade,
  type text not null check (type in ('message','nearby','favorite')),
  title text not null, body text,
  ad_id uuid references public.gt_ads(id) on delete cascade,
  conversation_id uuid references public.gt_conversations(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.gt_push_tokens (
  token text primary key,
  user_id uuid not null references public.gt_profiles(id) on delete cascade,
  platform text,
  created_at timestamptz not null default now()
);

-- ============ Suppression de compte GORETROC ============
-- Les photos sont effacées par l'app (API de stockage) juste avant cet appel.
-- Supprime les données GORETROC. Le compte de connexion n'est supprimé
-- que s'il ne sert pas aussi à Échangeo.
create or replace function public.gt_delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Non connecté'; end if;
  delete from public.gt_profiles where id = uid;
  if not exists (select 1 from public.profiles where id = uid) then
    delete from auth.users where id = uid;
  end if;
end $$;
