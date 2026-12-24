export type Lieu = { nom: string; lat: number; lng: number };

/** En dessous, le service propose une commune sans rapport avec ce qui a été écrit. */
const SCORE_MINIMUM = 0.5;

type Reponse = { features?: { geometry?: { coordinates?: number[] }; properties?: { city?: string; label?: string; score?: number } }[] };

/** Position arrondie à environ 1 km, comme partout dans l'app. */
const arrondir = (x: number) => Math.round(x * 100) / 100;

/** Première commune de la réponse du service, ou null si rien ne correspond vraiment. */
export function lireCommune(j: unknown): Lieu | null {
  const f = (j as Reponse | null)?.features?.[0];
  const [lng, lat] = f?.geometry?.coordinates ?? [];
  const nom = f?.properties?.city ?? f?.properties?.label;
  if (!nom || !Number.isFinite(lat) || !Number.isFinite(lng) || (f?.properties?.score ?? 0) < SCORE_MINIMUM) return null;
  return { nom, lat: arrondir(lat), lng: arrondir(lng) };
}

/**
 * Trouve une commune par son nom ou son code postal (Géoplateforme de l'État).
 * Rend null si elle n'existe pas ; lance une erreur si le service ne répond pas.
 */
export async function trouverCommune(saisie: string): Promise<Lieu | null> {
  const q = saisie.trim().slice(0, 100);
  if (q.length < 2) return null;
  const cp = /^\d{5}$/.test(q) ? `&postcode=${q}` : '';
  const r = await fetch(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q)}${cp}&type=municipality&limit=1`);
  if (r.status === 400) return null; // texte refusé par le service (signes seuls, par exemple)
  if (!r.ok) throw new Error('La recherche de ville ne répond pas. Réessaie dans un instant.');
  return lireCommune(await r.json());
}
