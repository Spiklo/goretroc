-- GORETROC : notifications visibles dans l'app.
--
-- Les tables gt_notifications et gt_notification_settings existaient déjà, mais
-- rien ne les remplissait. Trois déclencheurs le font maintenant :
--   1. message reçu ; 2. annonce mise en favori ; 3. nouvelle annonce dans la ville suivie.
-- Rien n'est envoyé à l'extérieur. Le texte des messages n'est pas recopié.
-- Une panne des notifications ne bloque jamais un message, un favori ou une annonce.
--
-- Essai annulé : supabase/essais/008_essai_annule.sql
-- Retour en arrière : supabase/retour-arriere/008_goretroc_notifications.sql

-- Un membre lit et supprime ses notifications, et les marque comme lues. Il ne peut ni en créer ni les réécrire.
revoke insert, update on public.gt_notifications from anon, authenticated;
grant update (read) on public.gt_notifications to authenticated;

create index if not exists gt_notifications_membre_date_idx on public.gt_notifications (user_id, created_at desc);
create index if not exists gt_notifications_date_idx on public.gt_notifications (created_at);

alter table public.gt_notification_settings drop constraint if exists gt_notification_settings_city_longueur;
alter table public.gt_notification_settings add constraint gt_notification_settings_city_longueur
  check (city is null or char_length(city) between 2 and 80);

-- « Saint-Denis », « saint denis » et « St Denis » sont la même ville.
create or replace function private.gt_ville(t text)
returns text language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(regexp_replace(
    trim(regexp_replace(private.gt_norm(t), '[^a-z0-9]+', ' ', 'g')),
    '\mst\M', 'saint', 'g'), '\mste\M', 'sainte', 'g'), '')
$$;
create index if not exists gt_notification_settings_ville_idx
  on public.gt_notification_settings (private.gt_ville(city)) where on_nearby and city is not null;

-- Sans réglage enregistré, le membre reçoit les messages et les favoris.
create or replace function private.gt_notif_voulue(p_membre uuid, p_type text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select case p_type when 'message' then s.on_message when 'favorite' then s.on_favorite else s.on_nearby end
                   from public.gt_notification_settings s where s.user_id = p_membre), true)
$$;

-- Efface les notifications de plus de 90 jours, à chaque nouvelle notification.
create or replace function private.gt_notif_menage()
returns void language sql security definer set search_path = '' as $$
  delete from public.gt_notifications where created_at < now() - interval '90 days'
$$;

create or replace function private.gt_notif_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare c record; destinataire uuid; pseudo text; annonce text;
begin
  select buyer_id, seller_id, ad_id into c from public.gt_conversations where id = new.conversation_id;
  if not found then return new; end if;
  destinataire := case when new.sender_id = c.buyer_id then c.seller_id else c.buyer_id end;
  if destinataire = new.sender_id or private.gt_is_blocked(c.buyer_id, c.seller_id)
     or not private.gt_notif_voulue(destinataire, 'message') then return new; end if;
  -- une seule notification non lue par conversation : la nouvelle remplace la précédente
  delete from public.gt_notifications
    where user_id = destinataire and conversation_id = new.conversation_id and type = 'message' and not read;
  select username into pseudo from public.gt_profiles where id = new.sender_id;
  select title into annonce from public.gt_ads where id = c.ad_id;
  insert into public.gt_notifications (user_id, type, title, body, ad_id, conversation_id)
  values (destinataire, 'message', 'Nouveau message de ' || coalesce(pseudo, 'un membre'), annonce, c.ad_id, new.conversation_id);
  perform private.gt_notif_menage();
  return new;
exception when others then
  raise warning 'gt_notif_message : %', sqlstate;
  return new;
end $$;

create or replace function private.gt_notif_favori()
returns trigger language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select id, user_id, title, status into a from public.gt_ads where id = new.ad_id;
  if not found or a.status <> 'active' or a.user_id = new.user_id or private.gt_is_blocked(a.user_id, new.user_id)
     or not private.gt_notif_voulue(a.user_id, 'favorite') then return new; end if;
  -- mettre et retirer un favori en boucle ne doit pas inonder l'auteur : une fois par jour et par annonce
  if exists (select 1 from public.gt_notifications
             where user_id = a.user_id and ad_id = a.id and type = 'favorite' and created_at > now() - interval '1 day') then
    return new;
  end if;
  insert into public.gt_notifications (user_id, type, title, body, ad_id)
  values (a.user_id, 'favorite', 'Ton annonce plaît !', a.title, a.id);
  perform private.gt_notif_menage();
  return new;
exception when others then
  raise warning 'gt_notif_favori : %', sqlstate;
  return new;
end $$;

create or replace function private.gt_notif_annonce()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- annonce masquée ou supprimée : elle ne doit plus être annoncée dans la ville
    delete from public.gt_notifications where ad_id = new.id and type = 'nearby';
    return new;
  end if;
  if new.status <> 'active' or private.gt_ville(new.city) is null then return new; end if;
  insert into public.gt_notifications (user_id, type, title, body, ad_id)
  select s.user_id, 'nearby', 'Nouvelle annonce à ' || new.city, new.title, new.id
  from public.gt_notification_settings s
  where s.on_nearby and s.city is not null and private.gt_ville(s.city) = private.gt_ville(new.city)
    and s.user_id <> new.user_id and not private.gt_is_blocked(s.user_id, new.user_id)
  limit 1000;
  perform private.gt_notif_menage();
  return new;
exception when others then
  raise warning 'gt_notif_annonce : %', sqlstate;
  return new;
end $$;

revoke execute on function private.gt_notif_voulue(uuid, text), private.gt_notif_menage(),
  private.gt_notif_message(), private.gt_notif_favori(), private.gt_notif_annonce() from public, anon, authenticated;

drop trigger if exists gt_notif_message on public.gt_messages;
create trigger gt_notif_message after insert on public.gt_messages
  for each row execute function private.gt_notif_message();
drop trigger if exists gt_notif_favori on public.gt_favorites;
create trigger gt_notif_favori after insert on public.gt_favorites
  for each row execute function private.gt_notif_favori();
drop trigger if exists gt_notif_annonce on public.gt_ads;
create trigger gt_notif_annonce after insert on public.gt_ads
  for each row execute function private.gt_notif_annonce();
drop trigger if exists gt_notif_annonce_retiree on public.gt_ads;
create trigger gt_notif_annonce_retiree after update of status on public.gt_ads
  for each row when (old.status = 'active' and new.status <> 'active') execute function private.gt_notif_annonce();
