import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { decode } from 'base64-arraybuffer';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import { PHOTO_BUCKET, supabase } from '@/lib/supabase';

// Mêmes catégories qu'Échangeo
export const CATEGORIES = ['Maison', 'Électronique', 'Vêtements', 'Jardin', 'Sport', 'Loisirs', 'Véhicules', 'Services', 'Autres'] as const;
export type Categorie = (typeof CATEGORIES)[number];

// En base : « Echange » sans accent (comme Échangeo), « Don », « Service », « Recherche » (Je cherche)
export type TypeAnnonce = 'Echange' | 'Don' | 'Service' | 'Recherche';
export const TYPES: { cle: TypeAnnonce; label: string; contrepartie: string }[] = [
  { cle: 'Echange', label: 'Échange', contrepartie: 'À échanger' },
  { cle: 'Don', label: 'Don', contrepartie: 'Gratuit' },
  { cle: 'Service', label: 'Service', contrepartie: 'Coup de main' },
  { cle: 'Recherche', label: 'Je cherche', contrepartie: 'Recherché' },
];
export const ETATS = ['Neuf', 'Très bon état', 'Bon état', 'Usé'] as const;
export type Etat = (typeof ETATS)[number];

export const labelType = (t: TypeAnnonce) => TYPES.find((x) => x.cle === t)?.label ?? t;
export const contrepartie = (t: TypeAnnonce) => TYPES.find((x) => x.cle === t)?.contrepartie ?? '';

type IconName = ComponentProps<typeof Ionicons>['name'];
export const ICONE_CATEGORIE: Record<Categorie, IconName> = {
  Maison: 'home-outline', Électronique: 'phone-portrait-outline', Vêtements: 'shirt-outline',
  Jardin: 'leaf-outline', Sport: 'bicycle-outline', Loisirs: 'game-controller-outline',
  Véhicules: 'car-outline', Services: 'construct-outline', Autres: 'cube-outline',
};

export type Annonce = {
  id: string;
  user_id: string;
  titre: string;
  description: string;
  categorie: Categorie;
  type: TypeAnnonce;
  recherche: string | null;
  ville: string;
  codePostal: string | null;
  statut: 'active' | 'paused' | 'removed';
  creeLe: string;
  auteur: string;
  photos: string[];
  lat: number | null;
  lng: number | null;
  etat: Etat | null;
};

const SELECT = 'id, user_id, title, description, category, ad_type, wanted, city, postal_code, lat, lng, status, created_at, item_condition, gt_profiles!gt_ads_user_id_fkey(username), gt_ad_photos(url, position)';

type Ligne = {
  id: string; user_id: string; title: string; description: string; category: Categorie; ad_type: TypeAnnonce;
  wanted: string | null; city: string; postal_code: string | null; lat: number | null; lng: number | null; status: Annonce['statut']; created_at: string; item_condition: Etat | null;
  gt_profiles: { username: string } | { username: string }[] | null;
  gt_ad_photos: { url: string; position: number }[] | null;
};

function versAnnonce(r: Ligne): Annonce {
  const prof = Array.isArray(r.gt_profiles) ? r.gt_profiles[0] : r.gt_profiles;
  return {
    id: r.id, user_id: r.user_id, titre: r.title, description: r.description, categorie: r.category, type: r.ad_type,
    recherche: r.wanted, ville: r.city, codePostal: r.postal_code, statut: r.status, creeLe: r.created_at,
    auteur: prof?.username ?? 'Membre GORETROC',
    photos: [...(r.gt_ad_photos ?? [])].sort((a, b) => a.position - b.position).map((p) => p.url),
    lat: r.lat, lng: r.lng, etat: r.item_condition ?? null,
  };
}

/** Date relative courte : « À l'instant », « Il y a 3 h », « Hier », « 12/12/2026 ». */
export function quand(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  if (min < 24 * 60) return `Il y a ${Math.round(min / 60)} h`;
  if (min < 48 * 60) return 'Hier';
  if (min < 7 * 24 * 60) return `Il y a ${Math.round(min / 1440)} j`;
  return new Date(iso).toLocaleDateString('fr-FR');
}

export const PAR_PAGE = 30;

export type Filtres = {
  q?: string; type?: TypeAnnonce | null; categorie?: Categorie | null;
  position?: { lat: number; lng: number } | null; rayonKm?: number | null;
};

/** Recherche côté serveur (sans accents, rayon en km), par pages de 30. */
export async function rechercherAnnonces(f: Filtres, page = 0): Promise<Annonce[]> {
  const { data, error } = await supabase.rpc('gt_rechercher', {
    p_q: f.q?.trim() || null,
    p_type: f.type ?? null,
    p_categorie: f.categorie ?? null,
    p_lat: f.position && f.rayonKm ? f.position.lat : null,
    p_lng: f.position && f.rayonKm ? f.position.lng : null,
    p_rayon_km: f.position && f.rayonKm ? f.rayonKm : null,
  }).select(SELECT).range(page * PAR_PAGE, page * PAR_PAGE + PAR_PAGE - 1);
  if (error) throw error;
  return (data as unknown as Ligne[]).map(versAnnonce);
}

export async function annoncesParIds(ids: string[]): Promise<Annonce[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase.from('gt_ads').select(SELECT).in('id', ids).eq('status', 'active');
  if (error) throw error;
  return (data as unknown as Ligne[]).map(versAnnonce);
}

/** Distance en km entre deux points (formule de haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Position approximative (arrondie à environ 1 km) pour protéger la vie privée. */
const arrondir = (x: number) => Math.round(x * 100) / 100;

export async function maPosition(): Promise<{ lat: number; lng: number } | null> {
  // Navigateur : on passe directement par la géolocalisation du navigateur (Safari, Chrome…)
  if (typeof navigator !== 'undefined' && (globalThis as { document?: unknown }).document && navigator.geolocation) {
    return new Promise((ok) => {
      navigator.geolocation.getCurrentPosition(
        (p) => ok({ lat: arrondir(p.coords.latitude), lng: arrondir(p.coords.longitude) }),
        () => ok(null),
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
      );
    });
  }
  // App iPhone / Android
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  let p = null;
  try { p = await Location.getLastKnownPositionAsync(); } catch { /* pas de position récente */ }
  if (!p) p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return p ? { lat: arrondir(p.coords.latitude), lng: arrondir(p.coords.longitude) } : null;
}

/** Coordonnées approximatives d'une ville (pour la recherche « autour de moi »).
 *  1) Géoplateforme de l'État (data.geopf.fr), qui marche aussi dans un navigateur ;
 *  2) sinon le géocodeur du téléphone. */
export async function localiserVille(ville: string, codePostal: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const q = encodeURIComponent(ville);
    const cp = /^[0-9]{5}$/.test(codePostal) ? `&postcode=${codePostal}` : '';
    const r = await fetch(`https://data.geopf.fr/geocodage/search?q=${q}${cp}&type=municipality&limit=1`);
    if (r.ok) {
      const j = (await r.json()) as { features?: { geometry?: { coordinates?: [number, number] } }[] };
      const c = j.features?.[0]?.geometry?.coordinates;
      if (c) return { lat: arrondir(c[1]), lng: arrondir(c[0]) };
    }
  } catch { /* on essaie le téléphone */ }
  try {
    const r = await Location.geocodeAsync(`${codePostal ? codePostal + ' ' : ''}${ville}, France`);
    return r[0] ? { lat: arrondir(r[0].latitude), lng: arrondir(r[0].longitude) } : null;
  } catch {
    return null;
  }
}

/** Réduit la photo (1600 px max) et la compresse avant l'envoi. */
export async function preparerPhoto(uri: string, largeur?: number): Promise<PhotoChoisie> {
  const actions = largeur && largeur > 1600 ? [{ resize: { width: 1600 } }] : [];
  const r = await ImageManipulator.manipulateAsync(uri, actions, { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true });
  return { uri: r.uri, base64: r.base64 ?? '', mimeType: 'image/jpeg' };
}

export async function lireAnnonce(id: string): Promise<Annonce | null> {
  const { data, error } = await supabase.from('gt_ads').select(SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? versAnnonce(data as unknown as Ligne) : null;
}

export async function mesAnnonces(uid: string): Promise<Annonce[]> {
  const { data, error } = await supabase.from('gt_ads').select(SELECT)
    .eq('user_id', uid).neq('status', 'removed').order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as Ligne[]).map(versAnnonce);
}

export type PhotoChoisie = { uri: string; base64: string; mimeType: string };

export type NouvelleAnnonce = {
  titre: string; description: string; categorie: Categorie; type: TypeAnnonce;
  recherche: string; ville: string; codePostal: string; photos: PhotoChoisie[]; etat: Etat | null;
};

export async function publierAnnonce(uid: string, a: NouvelleAnnonce): Promise<string> {
  const coord = await localiserVille(a.ville.trim(), a.codePostal.trim());
  const { data, error } = await supabase.from('gt_ads').insert({
    lat: coord?.lat ?? null,
    lng: coord?.lng ?? null,
    user_id: uid,
    title: a.titre.trim(),
    description: a.description.trim(),
    category: a.categorie,
    ad_type: a.type,
    wanted: a.type === 'Echange' && a.recherche.trim() ? a.recherche.trim() : null,
    city: a.ville.trim(),
    postal_code: a.codePostal.trim() || null,
    item_condition: a.type === 'Service' || a.type === 'Recherche' ? null : a.etat,
  }).select('id').single();
  if (error) throw error;
  const adId = data.id as string;
  try {
    await envoyerPhotos(uid, adId, a.photos, 1);
  } catch (e) {
    // en cas d'échec d'une photo, on n'abandonne pas une annonce à moitié publiée
    await supprimerAnnonce(uid, adId).catch(() => {});
    throw e;
  }
  return adId;
}

async function envoyerPhotos(uid: string, adId: string, photos: PhotoChoisie[], debut: number) {
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const ext = p.mimeType === 'image/png' ? 'png' : p.mimeType === 'image/webp' ? 'webp' : 'jpg';
    const chemin = `${uid}/${adId}/${debut + i}-${Date.now()}.${ext}`;
    const { error: e1 } = await supabase.storage.from(PHOTO_BUCKET)
      .upload(chemin, decode(p.base64), { contentType: p.mimeType, upsert: false });
    if (e1) throw e1;
    const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(chemin).data.publicUrl;
    const { error: e2 } = await supabase.from('gt_ad_photos').insert({ ad_id: adId, url, position: debut + i });
    if (e2) throw e2;
  }
}

/** Chemin de stockage d'une photo à partir de son adresse publique. */
function cheminDepuisUrl(url: string) {
  const i = url.indexOf(`/${PHOTO_BUCKET}/`);
  return i >= 0 ? decodeURIComponent(url.slice(i + PHOTO_BUCKET.length + 2)) : null;
}

/** Modifie une annonce : textes, photos retirées et nouvelles photos. */
export async function modifierAnnonce(
  uid: string, adId: string, a: Omit<NouvelleAnnonce, 'photos'>,
  photosGardees: string[], photosRetirees: string[], nouvelles: PhotoChoisie[],
) {
  const coord = await localiserVille(a.ville.trim(), a.codePostal.trim());
  const { error } = await supabase.from('gt_ads').update({
    title: a.titre.trim(), description: a.description.trim(), category: a.categorie, ad_type: a.type,
    wanted: a.type === 'Echange' && a.recherche.trim() ? a.recherche.trim() : null,
    city: a.ville.trim(), postal_code: a.codePostal.trim() || null,
    lat: coord?.lat ?? null, lng: coord?.lng ?? null,
    item_condition: a.type === 'Service' || a.type === 'Recherche' ? null : a.etat,
  }).eq('id', adId);
  if (error) throw error;
  if (photosRetirees.length) {
    const { error: e } = await supabase.from('gt_ad_photos').delete().eq('ad_id', adId).in('url', photosRetirees);
    if (e) throw e;
    const chemins = photosRetirees.map(cheminDepuisUrl).filter((c): c is string => !!c);
    if (chemins.length) await supabase.storage.from(PHOTO_BUCKET).remove(chemins);
  }
  if (nouvelles.length) await envoyerPhotos(uid, adId, nouvelles, photosGardees.length + 1);
}

export async function supprimerAnnonce(uid: string, adId: string) {
  const dossier = `${uid}/${adId}`;
  const { data: fichiers } = await supabase.storage.from(PHOTO_BUCKET).list(dossier, { limit: 100 });
  const chemins = (fichiers ?? []).map((f) => `${dossier}/${f.name}`);
  if (chemins.length) await supabase.storage.from(PHOTO_BUCKET).remove(chemins);
  const { error } = await supabase.from('gt_ads').delete().eq('id', adId);
  if (error) throw error;
}

/** Les autres annonces actives d'un membre (fiche annonce). */
export async function annoncesDuMembre(uid: string, sauf: string): Promise<Annonce[]> {
  const { data, error } = await supabase.from('gt_ads').select(SELECT)
    .eq('user_id', uid).eq('status', 'active').neq('id', sauf).order('created_at', { ascending: false }).limit(12);
  if (error) throw error;
  return (data as unknown as Ligne[]).map(versAnnonce);
}

/** Annonces de la même catégorie (« Ces annonces peuvent vous intéresser »). */
export async function annoncesSimilaires(a: Annonce): Promise<Annonce[]> {
  const { data, error } = await supabase.from('gt_ads').select(SELECT)
    .eq('category', a.categorie).eq('status', 'active').neq('id', a.id).neq('user_id', a.user_id)
    .order('created_at', { ascending: false }).limit(12);
  if (error) throw error;
  return (data as unknown as Ligne[]).map(versAnnonce);
}

/** Infos publiques du membre : date d'inscription et nombre d'annonces actives. */
export async function infosMembre(uid: string): Promise<{ depuis: string | null; nbAnnonces: number }> {
  const [p, n] = await Promise.all([
    supabase.from('gt_profiles').select('created_at').eq('id', uid).maybeSingle(),
    supabase.from('gt_ads').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('status', 'active'),
  ]);
  return { depuis: (p.data as { created_at: string } | null)?.created_at ?? null, nbAnnonces: n.count ?? 0 };
}
