import type { Alerte } from '@/data/alertes';
import type { Filtres } from '@/data/annonces';

/**
 * Paramètres envoyés à l'accueil quand on ouvre une alerte.
 * L'accueil retrouve le rayon et la position grâce à l'identifiant : la position n'apparaît jamais dans l'adresse.
 * « ouverture » change à chaque fois, pour que rouvrir la même alerte remette bien ses filtres.
 */
export function parametresOuverture(a: Alerte, ouverture: number) {
  return { q: a.q, categorie: a.categorie ?? '', type: a.type ?? '', alerte: a.id, ouverture: String(ouverture) };
}

/** Filtres exacts d'une alerte : les mêmes pour compter ses nouveautés et pour l'ouvrir. */
export function filtresAlerte(a: Alerte): Required<Filtres> {
  const position = a.lat != null && a.lng != null && a.rayonKm ? { lat: a.lat, lng: a.lng } : null;
  return { q: a.q, type: a.type, categorie: a.categorie, position, rayonKm: position ? a.rayonKm : null };
}
