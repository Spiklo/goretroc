-- Retour en arrière de 008 : plus aucune notification n'est créée.
-- Les tables existaient avant 008 : elles restent, avec les réglages des membres.
-- Publier d'abord une version de l'app sans l'écran Notifications n'est pas
-- obligatoire : l'écran resterait simplement vide.
drop trigger if exists gt_notif_message on public.gt_messages;
drop trigger if exists gt_notif_favori on public.gt_favorites;
drop trigger if exists gt_notif_annonce on public.gt_ads;
drop trigger if exists gt_notif_annonce_retiree on public.gt_ads;
drop function if exists private.gt_notif_message();
drop function if exists private.gt_notif_favori();
drop function if exists private.gt_notif_annonce();
drop function if exists private.gt_notif_menage();
drop function if exists private.gt_notif_voulue(uuid, text);
drop index if exists public.gt_notification_settings_ville_idx;
drop function if exists private.gt_ville(text);
drop index if exists public.gt_notifications_membre_date_idx;
drop index if exists public.gt_notifications_date_idx;
alter table public.gt_notification_settings drop constraint if exists gt_notification_settings_city_longueur;
revoke update (read) on public.gt_notifications from authenticated;
grant insert, update on public.gt_notifications to authenticated;
