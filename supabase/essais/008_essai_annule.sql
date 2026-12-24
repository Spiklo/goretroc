-- Essai de 008 dans une transaction ANNULÉE : rien n'est gardé dans la base.
-- Résultat attendu : « ESSAI 008 REUSSI ». Sinon, une erreur dit quel point échoue.
-- Si 008 est déjà appliquée, l'essai marche aussi : la migration se relance sans dommage.
begin;


revoke insert, update on public.gt_notifications from anon, authenticated;
grant update (read) on public.gt_notifications to authenticated;

create index if not exists gt_notifications_membre_date_idx on public.gt_notifications (user_id, created_at desc);
create index if not exists gt_notifications_date_idx on public.gt_notifications (created_at);

alter table public.gt_notification_settings drop constraint if exists gt_notification_settings_city_longueur;
alter table public.gt_notification_settings add constraint gt_notification_settings_city_longueur
  check (city is null or char_length(city) between 2 and 80);

create or replace function private.gt_ville(t text)
returns text language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(regexp_replace(
    trim(regexp_replace(private.gt_norm(t), '[^a-z0-9]+', ' ', 'g')),
    '\mst\M', 'saint', 'g'), '\mste\M', 'sainte', 'g'), '')
$$;
create index if not exists gt_notification_settings_ville_idx
  on public.gt_notification_settings (private.gt_ville(city)) where on_nearby and city is not null;

create or replace function private.gt_notif_voulue(p_membre uuid, p_type text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select case p_type when 'message' then s.on_message when 'favorite' then s.on_favorite else s.on_nearby end
                   from public.gt_notification_settings s where s.user_id = p_membre), true)
$$;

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

-- Trois comptes fictifs, qui n'existent que pendant cet essai.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'essai-a@example.invalid', '{"app":"goretroc","username":"EssaiAnne","terms_version":"2099-01-01"}'),
  ('00000000-0000-4000-8000-00000000000b', 'essai-b@example.invalid', '{"app":"goretroc","username":"EssaiBob","terms_version":"2099-01-01"}'),
  ('00000000-0000-4000-8000-00000000000c', 'essai-c@example.invalid', '{"app":"goretroc","username":"EssaiCleo","terms_version":"2099-01-01"}');

do $$
declare
  a uuid := '00000000-0000-4000-8000-00000000000a';
  b uuid := '00000000-0000-4000-8000-00000000000b';
  c uuid := '00000000-0000-4000-8000-00000000000c';
  annonce uuid; conv uuid; n int; r record;
begin
  -- Bob suit « saint denis », Cléo suit une autre ville
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',b)::text, true);
  set local role authenticated;
  insert into public.gt_notification_settings (user_id, city) values (b, 'saint denis essai');
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',c)::text, true);
  insert into public.gt_notification_settings (user_id, city) values (c, 'Ailleurs essai');

  -- 1. Anne publie : Bob seul est prévenu, l'autrice non
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',a)::text, true);
  insert into public.gt_ads (user_id, title, description, category, ad_type, city)
    values (a, 'Annonce essai', 'Description pour essai', 'Maison', 'Don', 'St-Denis Éssai') returning id into annonce;
  reset role;
  select count(*) into n from public.gt_notifications where ad_id = annonce;
  if n <> 1 or not exists (select 1 from public.gt_notifications where ad_id = annonce and user_id = b and type = 'nearby') then
    raise exception 'ESSAI 008 : nouvelle annonce, % notification(s)', n; end if;

  -- 2. Bob met en favori deux fois de suite : une seule notification, sans son nom
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',b)::text, true);
  set local role authenticated;
  insert into public.gt_favorites (user_id, ad_id) values (b, annonce);
  delete from public.gt_favorites where user_id = b and ad_id = annonce;
  insert into public.gt_favorites (user_id, ad_id) values (b, annonce);
  reset role;
  select count(*) into n from public.gt_notifications where user_id = a and type = 'favorite';
  if n <> 1 or exists (select 1 from public.gt_notifications where user_id = a and type = 'favorite' and (title || coalesce(body,'')) like '%EssaiBob%') then
    raise exception 'ESSAI 008 : favori, % notification(s)', n; end if;

  -- 3. Bob écrit deux messages : Anne a une seule notification, sans le texte
  set local role authenticated;
  insert into public.gt_conversations (ad_id, buyer_id, seller_id) values (annonce, b, a) returning id into conv;
  insert into public.gt_messages (conversation_id, sender_id, content) values (conv, b, 'texte-prive-1');
  insert into public.gt_messages (conversation_id, sender_id, content) values (conv, b, 'texte-prive-2');
  reset role;
  select count(*) into n from public.gt_notifications where user_id = a and type = 'message';
  select * into r from public.gt_notifications where user_id = a and type = 'message' limit 1;
  if n <> 1 or r.title <> 'Nouveau message de EssaiBob' or r.body like '%prive%' or r.conversation_id <> conv then
    raise exception 'ESSAI 008 : message, % notification(s)', n; end if;
  if exists (select 1 from public.gt_notifications where user_id = b and type = 'message') then
    raise exception 'ESSAI 008 : l''expéditeur est prévenu de son propre message'; end if;

  -- 4. Cléo ne voit rien des autres, ne peut ni créer ni réécrire
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',c)::text, true);
  set local role authenticated;
  select count(*) into n from public.gt_notifications;
  if n <> 0 then raise exception 'ESSAI 008 : Cléo voit % notification(s) des autres', n; end if;
  update public.gt_notifications set read = true where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'ESSAI 008 : Cléo modifie celles des autres'; end if;
  begin
    insert into public.gt_notifications (user_id, type, title) values (a, 'message', 'faux');
    raise exception 'ESSAI 008 : fausse notification possible';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.gt_notification_settings (user_id, city) values (a, 'Pirate');
    raise exception 'ESSAI 008 : réglage d''un autre modifiable';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',a)::text, true);
  begin
    update public.gt_notifications set title = 'faux' where user_id = a;
    raise exception 'ESSAI 008 : titre réécrit';
  exception when insufficient_privilege then null; end;

  -- 5. Anne lit, puis coupe les messages : plus rien de nouveau
  update public.gt_notifications set read = true where conversation_id = conv;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'ESSAI 008 : lecture impossible'; end if;
  insert into public.gt_notification_settings (user_id, on_message) values (a, false);
  perform set_config('request.jwt.claims', json_build_object('role','authenticated','sub',b)::text, true);
  insert into public.gt_messages (conversation_id, sender_id, content) values (conv, b, 'texte-prive-3');
  reset role;
  select count(*) into n from public.gt_notifications where user_id = a and type = 'message' and not read;
  if n <> 0 then raise exception 'ESSAI 008 : réglage ignoré'; end if;

  -- 6. Bob bloque Anne : sa prochaine annonce ne le prévient pas
  insert into public.gt_user_blocks (blocker_id, blocked_id) values (b, a);
  insert into public.gt_ads (user_id, title, description, category, ad_type, city)
    values (a, 'Deuxième essai', 'Description pour essai', 'Maison', 'Don', 'Saint-Denis Essai');
  select count(*) into n from public.gt_notifications where user_id = b and type = 'nearby';
  if n <> 1 then raise exception 'ESSAI 008 : blocage ignoré'; end if;

  -- 7. annonce masquée : elle disparaît des notifications de ville
  perform set_config('request.jwt.claims', json_build_object('role','service_role')::text, true);
  update public.gt_ads set status = 'paused' where id = annonce;
  if exists (select 1 from public.gt_notifications where ad_id = annonce and type = 'nearby') then
    raise exception 'ESSAI 008 : annonce masquée encore annoncée'; end if;

  -- 8. ménage des 90 jours, à la notification suivante
  insert into public.gt_notifications (user_id, type, title, created_at) values (c, 'message', 'vieille', now() - interval '91 days');
  insert into public.gt_ads (user_id, title, description, category, ad_type, city)
    values (a, 'Troisième essai', 'Description pour essai', 'Maison', 'Don', 'Ailleurs essai');
  if exists (select 1 from public.gt_notifications where title = 'vieille') then raise exception 'ESSAI 008 : ménage non fait'; end if;

  -- 9. compte supprimé : ses notifications et réglages partent avec lui
  delete from public.gt_profiles where id = b;
  if exists (select 1 from public.gt_notifications where user_id = b) or exists (select 1 from public.gt_notification_settings where user_id = b) then
    raise exception 'ESSAI 008 : traces après suppression'; end if;
end $$;

select 'ESSAI 008 REUSSI' as resultat;
rollback;
