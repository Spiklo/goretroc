import { supabase } from '@/lib/supabase';
import { Annonce, Categorie, rechercherAnnonces, TypeAnnonce } from './annonces';

export type Alerte = {
  id: string; label: string; q: string; categorie: Categorie | null; type: TypeAnnonce | null;
  lat: number | null; lng: number | null; rayonKm: number | null; vueLe: string;
};

type Ligne = { id: string; label: string; q: string; category: Categorie | null; ad_type: TypeAnnonce | null; lat: number | null; lng: number | null; radius_km: number | null; last_seen_at: string };
const versAlerte = (r: Ligne): Alerte => ({ id: r.id, label: r.label, q: r.q, categorie: r.category, type: r.ad_type, lat: r.lat, lng: r.lng, rayonKm: r.radius_km, vueLe: r.last_seen_at });

export async function listerAlertes(): Promise<Alerte[]> {
  const { data, error } = await supabase.from('gt_search_alerts').select('id, label, q, category, ad_type, lat, lng, radius_km, last_seen_at').order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Ligne[]).map(versAlerte);
}

export async function creerAlerte(a: { q: string; categorie: Categorie | null; type: TypeAnnonce | null; position: { lat: number; lng: number } | null; rayonKm: number | null }) {
  const morceaux = [a.q.trim() && `« ${a.q.trim()} »`, a.categorie, a.type && (a.type === 'Recherche' ? 'Je cherche' : a.type === 'Echange' ? 'Échange' : a.type), a.rayonKm && a.position ? `${a.rayonKm} km` : null].filter(Boolean);
  const label = (morceaux.join(' · ') || 'Toutes les annonces').slice(0, 80);
  const { error } = await supabase.from('gt_search_alerts').insert({
    label, q: a.q.trim().slice(0, 80), category: a.categorie, ad_type: a.type,
    lat: a.rayonKm && a.position ? a.position.lat : null, lng: a.rayonKm && a.position ? a.position.lng : null,
    radius_km: a.rayonKm && a.position ? a.rayonKm : null,
  });
  if (error) throw error;
  return label;
}

export async function supprimerAlerte(id: string) {
  const { error } = await supabase.from('gt_search_alerts').delete().eq('id', id);
  if (error) throw error;
}

export async function marquerVue(id: string) {
  const { error } = await supabase.from('gt_search_alerts').update({ last_seen_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

/** Nouvelles annonces publiées depuis la dernière consultation de l'alerte (hors annonces du membre). */
export async function nouveautes(a: Alerte, moi: string): Promise<Annonce[]> {
  const res = await rechercherAnnonces({
    q: a.q, categorie: a.categorie, type: a.type,
    position: a.lat != null && a.lng != null ? { lat: a.lat, lng: a.lng } : null, rayonKm: a.rayonKm,
  }, 0);
  return res.filter((x) => x.creeLe > a.vueLe && x.user_id !== moi);
}
