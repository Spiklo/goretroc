-- GORETROC : avis après échange, badges, parrainage

-- ========== Parrainage ==========
alter table public.gt_profiles add column if not exists referred_by uuid references public.gt_profiles(id) on delete set null;

-- le parrain ne peut pas être modifié depuis l'application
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

create or replace function private.gt_parrain(p_pseudo text, p_moi uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.gt_profiles
  where lower(username) = lower(nullif(trim(p_pseudo), '')) and id <> p_moi limit 1
$$;

create or replace function private.gt_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'app', '') <> 'goretroc' then return new; end if;
  if coalesce(new.raw_user_meta_data ->> 'terms_version', '') = '' then
    raise exception 'Les conditions générales doivent être acceptées';
  end if;
  insert into public.gt_profiles (id, username, account_type, terms_version, referred_by)
  values (
    new.id,
    private.gt_unique_username(new.raw_user_meta_data ->> 'username'),
    case when new.raw_user_meta_data ->> 'account_type' = 'professionnel' then 'professionnel' else 'particulier' end,
    new.raw_user_meta_data ->> 'terms_version',
    private.gt_parrain(new.raw_user_meta_data ->> 'parrain', new.id)
  );
  return new;
end $$;

drop function if exists public.gt_join(text, text, text);
create or replace function public.gt_join(p_username text, p_terms_version text, p_account_type text default 'particulier', p_parrain text default null)
returns public.gt_profiles language plpgsql security definer set search_path = '' as $$
declare r public.gt_profiles;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  if coalesce(p_terms_version, '') = '' then raise exception 'Les conditions générales doivent être acceptées'; end if;
  insert into public.gt_profiles (id, username, account_type, terms_version, referred_by)
  values (auth.uid(), private.gt_unique_username(p_username),
          case when p_account_type = 'professionnel' then 'professionnel' else 'particulier' end, p_terms_version,
          private.gt_parrain(p_parrain, auth.uid()))
  on conflict (id) do update set terms_version = excluded.terms_version, terms_accepted_at = now()
  returning * into r;
  return r;
end $$;
revoke all on function public.gt_join(text, text, text, text) from public, anon;
grant execute on function public.gt_join(text, text, text, text) to authenticated;

create or replace function public.gt_mes_filleuls()
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.gt_profiles where referred_by = auth.uid()
$$;
revoke all on function public.gt_mes_filleuls() from public, anon;
grant execute on function public.gt_mes_filleuls() to authenticated;

-- ========== Avis après un échange ==========
create table if not exists public.gt_reviews (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.gt_conversations(id) on delete cascade,
  author_id uuid not null references public.gt_profiles(id) on delete cascade,
  target_id uuid not null references public.gt_profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 300),
  created_at timestamptz not null default now(),
  unique (conversation_id, author_id),
  check (author_id <> target_id)
);
create index if not exists gt_reviews_target_idx on public.gt_reviews (target_id, created_at desc);
alter table public.gt_reviews enable row level security;
create policy gt_reviews_select on public.gt_reviews for select to anon, authenticated using (true);
revoke all on public.gt_reviews from anon, authenticated;
grant select on public.gt_reviews to anon, authenticated;

-- Laisser (ou modifier) un avis : seulement après une vraie discussion (les deux ont écrit)
create or replace function public.gt_laisser_avis(p_conversation uuid, p_note int, p_commentaire text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare c public.gt_conversations; cible uuid;
begin
  select * into c from public.gt_conversations where id = p_conversation;
  if c.id is null or auth.uid() not in (c.buyer_id, c.seller_id) then raise exception 'Conversation introuvable'; end if;
  cible := case when auth.uid() = c.buyer_id then c.seller_id else c.buyer_id end;
  if not exists (select 1 from public.gt_messages where conversation_id = c.id and sender_id = c.buyer_id)
     or not exists (select 1 from public.gt_messages where conversation_id = c.id and sender_id = c.seller_id) then
    raise exception 'Vous pourrez laisser un avis quand vous aurez échangé des messages tous les deux.';
  end if;
  if exists (select 1 from public.gt_user_blocks where (blocker_id = cible and blocked_id = auth.uid())) then
    raise exception 'Avis impossible avec ce membre.';
  end if;
  insert into public.gt_reviews (conversation_id, author_id, target_id, rating, comment)
  values (c.id, auth.uid(), cible, greatest(1, least(5, p_note)), left(coalesce(trim(p_commentaire), ''), 300))
  on conflict (conversation_id, author_id) do update set rating = excluded.rating, comment = excluded.comment, created_at = now();
end $$;
revoke all on function public.gt_laisser_avis(uuid, int, text) from public, anon;
grant execute on function public.gt_laisser_avis(uuid, int, text) to authenticated;

-- Profil public : note, nombre d'avis, badges
create or replace function public.gt_profil_public(p_membre uuid)
returns json language sql stable security definer set search_path = '' as $$
  with conv as (
    select c.id,
      exists (select 1 from public.gt_messages m where m.conversation_id = c.id and m.sender_id = c.seller_id) as repondu
    from public.gt_conversations c
    where c.seller_id = p_membre
      and exists (select 1 from public.gt_messages m where m.conversation_id = c.id and m.sender_id = c.buyer_id)
  ), av as (select avg(rating)::numeric(3,2) as note, count(*) as nb from public.gt_reviews where target_id = p_membre)
  select json_build_object(
    'note', (select note from av),
    'nb_avis', (select nb from av),
    'reactif', (select count(*) >= 3 and avg(case when repondu then 1 else 0 end) >= 0.8 from conv),
    'confiance', (select nb >= 3 and note >= 4.5 from av),
    'parrain', exists (select 1 from public.gt_profiles where referred_by = p_membre)
  )
$$;
revoke all on function public.gt_profil_public(uuid) from public;
grant execute on function public.gt_profil_public(uuid) to anon, authenticated;

-- ========== Droits resserrés ==========
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'gt\_%' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke select on public.gt_profiles from anon, authenticated;
grant select (id, username, city, account_type, avatar_url, terms_version, terms_accepted_at, created_at) on public.gt_profiles to anon, authenticated;
