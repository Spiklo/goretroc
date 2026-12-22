import { supabase } from '@/lib/supabase';

export type ProfilPublic = { note: number | null; nbAvis: number; reactif: boolean; confiance: boolean; parrain: boolean };
export type Avis = { id: string; note: number; commentaire: string; auteur: string; le: string };

export async function profilPublic(uid: string): Promise<ProfilPublic> {
  const { data, error } = await supabase.rpc('gt_profil_public', { p_membre: uid });
  if (error) throw error;
  const d = data as { note: number | null; nb_avis: number; reactif: boolean | null; confiance: boolean | null; parrain: boolean };
  return { note: d.note != null ? Number(d.note) : null, nbAvis: d.nb_avis ?? 0, reactif: !!d.reactif, confiance: !!d.confiance, parrain: !!d.parrain };
}

export async function avisDuMembre(uid: string): Promise<Avis[]> {
  const { data, error } = await supabase.from('gt_reviews')
    .select('id, rating, comment, created_at, auteur:gt_profiles!gt_reviews_author_id_fkey(username)')
    .eq('target_id', uid).order('created_at', { ascending: false }).limit(5);
  if (error) throw error;
  type L = { id: string; rating: number; comment: string; created_at: string; auteur: { username: string } | { username: string }[] | null };
  return (data as unknown as L[]).map((r) => {
    const a = Array.isArray(r.auteur) ? r.auteur[0] : r.auteur;
    return { id: r.id, note: r.rating, commentaire: r.comment, auteur: a?.username ?? 'Membre', le: r.created_at };
  });
}

export async function laisserAvis(conversation: string, note: number, commentaire: string) {
  const { error } = await supabase.rpc('gt_laisser_avis', { p_conversation: conversation, p_note: note, p_commentaire: commentaire });
  if (error) throw error;
}

export async function mesFilleuls(): Promise<number> {
  const { data, error } = await supabase.rpc('gt_mes_filleuls');
  if (error) throw error;
  return (data as number) ?? 0;
}
