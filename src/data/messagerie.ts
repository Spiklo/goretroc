import { supabase } from '@/lib/supabase';

export type Conversation = {
  id: string;
  adId: string | null;
  titreAnnonce: string;
  autreId: string;
  autreNom: string;
  dernier: string;
  dernierLe: string;
};

export type Message = { id: string; auteur: string; texte: string; le: string };

type LigneConv = {
  id: string; ad_id: string | null; buyer_id: string; seller_id: string; created_at: string;
  gt_ads: { title: string } | null;
  acheteur: { username: string } | null;
  vendeur: { username: string } | null;
};

/** Retrouve la conversation sur cette annonce, ou la crée. */
export async function ouvrirConversation(adId: string, moi: string, vendeur: string): Promise<string> {
  const { data: existe } = await supabase.from('gt_conversations').select('id')
    .eq('ad_id', adId).eq('buyer_id', moi).maybeSingle();
  if (existe) return existe.id as string;
  const { data, error } = await supabase.from('gt_conversations')
    .insert({ ad_id: adId, buyer_id: moi, seller_id: vendeur }).select('id').single();
  if (error) {
    if (/row-level security/i.test(error.message)) {
      throw new Error("Impossible de contacter ce membre (annonce retirée ou membre bloqué).");
    }
    throw error;
  }
  return data.id as string;
}

export async function listerConversations(moi: string, bloques: string[]): Promise<Conversation[]> {
  const { data, error } = await supabase.from('gt_conversations')
    .select('id, ad_id, buyer_id, seller_id, created_at, gt_ads(title), acheteur:gt_profiles!gt_conversations_buyer_id_fkey(username), vendeur:gt_profiles!gt_conversations_seller_id_fkey(username)')
    .or(`buyer_id.eq.${moi},seller_id.eq.${moi}`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const lignes = (data ?? []) as unknown as LigneConv[];
  const ids = lignes.map((l) => l.id);
  const derniers = new Map<string, { texte: string; le: string }>();
  if (ids.length) {
    const { data: msgs } = await supabase.from('gt_messages').select('conversation_id, content, created_at')
      .in('conversation_id', ids).order('created_at', { ascending: false }).limit(500);
    for (const m of msgs ?? []) {
      if (!derniers.has(m.conversation_id as string)) derniers.set(m.conversation_id as string, { texte: m.content as string, le: m.created_at as string });
    }
  }
  return lignes
    .map((l) => {
      const jeSuisAcheteur = l.buyer_id === moi;
      const d = derniers.get(l.id);
      return {
        id: l.id,
        adId: l.ad_id,
        titreAnnonce: l.gt_ads?.title ?? 'Annonce retirée',
        autreId: jeSuisAcheteur ? l.seller_id : l.buyer_id,
        autreNom: (jeSuisAcheteur ? l.vendeur?.username : l.acheteur?.username) ?? 'Membre',
        dernier: d?.texte ?? 'Nouvelle conversation',
        dernierLe: d?.le ?? l.created_at,
      };
    })
    .filter((c) => !bloques.includes(c.autreId))
    .sort((a, b) => b.dernierLe.localeCompare(a.dernierLe));
}

export async function lireConversation(id: string, moi: string) {
  const { data, error } = await supabase.from('gt_conversations')
    .select('id, ad_id, buyer_id, seller_id, created_at, gt_ads(title), acheteur:gt_profiles!gt_conversations_buyer_id_fkey(username), vendeur:gt_profiles!gt_conversations_seller_id_fkey(username)')
    .eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const l = data as unknown as LigneConv;
  const jeSuisAcheteur = l.buyer_id === moi;
  return {
    id: l.id, adId: l.ad_id, titreAnnonce: l.gt_ads?.title ?? 'Annonce retirée',
    autreId: jeSuisAcheteur ? l.seller_id : l.buyer_id,
    autreNom: (jeSuisAcheteur ? l.vendeur?.username : l.acheteur?.username) ?? 'Membre',
  };
}

export async function listerMessages(convId: string): Promise<Message[]> {
  const { data, error } = await supabase.from('gt_messages').select('id, sender_id, content, created_at')
    .eq('conversation_id', convId).order('created_at', { ascending: true }).limit(500);
  if (error) throw error;
  return (data ?? []).map((m) => ({ id: m.id as string, auteur: m.sender_id as string, texte: m.content as string, le: m.created_at as string }));
}

export async function envoyerMessage(convId: string, moi: string, texte: string) {
  const { error } = await supabase.from('gt_messages').insert({ conversation_id: convId, sender_id: moi, content: texte.trim() });
  if (error) {
    if (/row-level security/i.test(error.message)) throw new Error("Message impossible : ce membre n'est plus joignable.");
    throw error;
  }
}

// ---------- Signalement et blocage ----------
export const MOTIFS = [
  'Arnaque ou fraude', 'Objet interdit ou illégal', 'Contenu choquant ou sexuel',
  'Insultes ou harcèlement', 'Menaces', 'Annonce trompeuse', 'Autre motif',
];

export async function signaler(moi: string, p: { adId?: string | null; membreId?: string | null; motif: string; details: string }) {
  const { error } = await supabase.from('gt_reports').insert({
    reporter_id: moi, ad_id: p.adId ?? null, reported_user_id: p.membreId ?? null,
    reason: p.motif, details: p.details.trim() || null,
  });
  if (error) throw error;
}
