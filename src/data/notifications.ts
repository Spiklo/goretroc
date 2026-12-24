import { supabase } from '@/lib/supabase';
import { debutConservation, Notification, Reglages, REGLAGES_DEPART, TypeNotification } from '@/lib/notifications';

type Ligne = { id: string; type: TypeNotification; title: string; body: string | null; ad_id: string | null; conversation_id: string | null; read: boolean; created_at: string };

// La base ne donne à chacun que ses propres notifications (règles RLS, Row Level Security : sécurité ligne par ligne).
export async function listerNotifications(): Promise<Notification[]> {
  const { data, error } = await supabase.from('gt_notifications')
    .select('id, type, title, body, ad_id, conversation_id, read, created_at')
    .gte('created_at', debutConservation(Date.now()))
    .order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data as Ligne[]).map((r) => ({
    id: r.id, type: r.type, titre: r.title, detail: r.body, annonceId: r.ad_id, conversationId: r.conversation_id, lue: r.read, le: r.created_at,
  }));
}

export async function compterNonLues(): Promise<{ total: number; messages: number }> {
  const { data, error } = await supabase.from('gt_notifications').select('type')
    .eq('read', false).gte('created_at', debutConservation(Date.now())).limit(100);
  if (error) throw error;
  return { total: data.length, messages: data.filter((n) => n.type === 'message').length };
}

export async function marquerLue(id: string) {
  const { error } = await supabase.from('gt_notifications').update({ read: true }).eq('id', id);
  if (error) throw error;
}

export async function marquerConversationLue(convId: string) {
  const { error } = await supabase.from('gt_notifications').update({ read: true }).eq('conversation_id', convId).eq('read', false);
  if (error) throw error;
}

export async function toutMarquerLu(moi: string) {
  const { error } = await supabase.from('gt_notifications').update({ read: true }).eq('user_id', moi).eq('read', false);
  if (error) throw error;
}

export async function supprimerNotification(id: string) {
  const { error } = await supabase.from('gt_notifications').delete().eq('id', id);
  if (error) throw error;
}

export async function lireReglages(moi: string): Promise<Reglages> {
  const { data, error } = await supabase.from('gt_notification_settings').select('on_message, on_favorite, on_nearby, city').eq('user_id', moi).maybeSingle();
  if (error) throw error;
  return data ? { messages: data.on_message, favoris: data.on_favorite, ville: data.on_nearby, nomVille: data.city } : REGLAGES_DEPART;
}

export async function enregistrerReglages(moi: string, r: Reglages) {
  const { error } = await supabase.from('gt_notification_settings').upsert({
    user_id: moi, on_message: r.messages, on_favorite: r.favoris, on_nearby: r.ville, city: r.nomVille, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
