-- GORETROC : sécurité ligne par ligne (RLS), droits d'accès et stockage des photos.
alter table public.gt_profiles enable row level security;
alter table public.gt_ads enable row level security;
alter table public.gt_ad_photos enable row level security;
alter table public.gt_favorites enable row level security;
alter table public.gt_user_blocks enable row level security;
alter table public.gt_conversations enable row level security;
alter table public.gt_messages enable row level security;
alter table public.gt_reports enable row level security;
alter table public.gt_notification_settings enable row level security;
alter table public.gt_notifications enable row level security;
alter table public.gt_push_tokens enable row level security;

-- Profils : pseudos visibles de tous, chacun modifie le sien. Création via inscription ou gt_join.
create policy "gt profils visibles" on public.gt_profiles for select to anon, authenticated using (true);
create policy "gt modifier son profil" on public.gt_profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Annonces
create policy "gt voir annonces actives" on public.gt_ads for select to anon, authenticated
  using (status = 'active' or (select auth.uid()) = user_id);
create policy "gt creer ses annonces" on public.gt_ads for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "gt modifier ses annonces" on public.gt_ads for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gt supprimer ses annonces" on public.gt_ads for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Photos d'annonces
create policy "gt voir photos" on public.gt_ad_photos for select to anon, authenticated
  using (exists (select 1 from public.gt_ads a where a.id = ad_id and (a.status = 'active' or a.user_id = (select auth.uid()))));
create policy "gt ajouter photos" on public.gt_ad_photos for insert to authenticated
  with check (exists (select 1 from public.gt_ads a where a.id = ad_id and a.user_id = (select auth.uid())));
create policy "gt supprimer photos" on public.gt_ad_photos for delete to authenticated
  using (exists (select 1 from public.gt_ads a where a.id = ad_id and a.user_id = (select auth.uid())));

-- Favoris
create policy "gt gerer ses favoris" on public.gt_favorites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Blocages
create policy "gt voir ses blocages" on public.gt_user_blocks for select to authenticated using ((select auth.uid()) = blocker_id);
create policy "gt bloquer" on public.gt_user_blocks for insert to authenticated with check ((select auth.uid()) = blocker_id);
create policy "gt debloquer" on public.gt_user_blocks for delete to authenticated using ((select auth.uid()) = blocker_id);

-- Conversations : seulement l'acheteur et le vendeur, jamais entre membres bloqués
create policy "gt voir ses conversations" on public.gt_conversations for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));
create policy "gt creer conversation" on public.gt_conversations for insert to authenticated
  with check ((select auth.uid()) = buyer_id and buyer_id <> seller_id
    and not private.gt_is_blocked(buyer_id, seller_id)
    and exists (select 1 from public.gt_ads a where a.id = ad_id and a.user_id = seller_id and a.status = 'active'));

create policy "gt voir messages" on public.gt_messages for select to authenticated
  using (exists (select 1 from public.gt_conversations c where c.id = conversation_id and (select auth.uid()) in (c.buyer_id, c.seller_id)));
create policy "gt envoyer message" on public.gt_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id and exists (select 1 from public.gt_conversations c
    where c.id = conversation_id and (select auth.uid()) in (c.buyer_id, c.seller_id)
      and not private.gt_is_blocked(c.buyer_id, c.seller_id)));

-- Signalements
create policy "gt signaler" on public.gt_reports for insert to authenticated with check ((select auth.uid()) = reporter_id);
create policy "gt voir ses signalements" on public.gt_reports for select to authenticated using ((select auth.uid()) = reporter_id);

-- Notifications
create policy "gt reglages notif" on public.gt_notification_settings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gt voir notifs" on public.gt_notifications for select to authenticated using ((select auth.uid()) = user_id);
create policy "gt lire notifs" on public.gt_notifications for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gt supprimer notifs" on public.gt_notifications for delete to authenticated using ((select auth.uid()) = user_id);
create policy "gt jetons push" on public.gt_push_tokens for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Droits d'accès API
grant select on public.gt_profiles, public.gt_ads, public.gt_ad_photos to anon;
grant select, update on public.gt_profiles to authenticated;
grant select, insert, update, delete on public.gt_ads, public.gt_ad_photos, public.gt_favorites,
  public.gt_user_blocks, public.gt_notification_settings, public.gt_notifications, public.gt_push_tokens to authenticated;
grant select, insert on public.gt_conversations, public.gt_messages, public.gt_reports to authenticated;

revoke all on function public.gt_join(text, text, text) from public, anon;
grant execute on function public.gt_join(text, text, text) to authenticated;
revoke all on function public.gt_delete_my_account() from public, anon;
grant execute on function public.gt_delete_my_account() to authenticated;
revoke all on function private.gt_handle_new_user() from public, anon, authenticated;
revoke all on function private.gt_unique_username(text) from public, anon, authenticated;

-- Stockage des photos : lecture publique, envoi seulement dans son propre dossier, 5 Mo, images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('goretroc-photos', 'goretroc-photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

create policy "gt photos lecture" on storage.objects for select to public
  using (bucket_id = 'goretroc-photos');
create policy "gt photos envoi" on storage.objects for insert to authenticated
  with check (bucket_id = 'goretroc-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "gt photos modif" on storage.objects for update to authenticated
  using (bucket_id = 'goretroc-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'goretroc-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "gt photos suppression" on storage.objects for delete to authenticated
  using (bucket_id = 'goretroc-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
