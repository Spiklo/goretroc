import type { TypeAnnonce } from '@/data/annonces';

// « Record » oblige à compléter cette liste si un nouveau type d'annonce est créé
const TYPES_CONNUS: Record<TypeAnnonce, true> = { Echange: true, Don: true, Service: true, Recherche: true };

/** Type reçu par l'écran « Déposer » : on garde tout type connu, sinon « Echange ». */
export function typeDepuisParametre(x: unknown): TypeAnnonce {
  return typeof x === 'string' && Object.hasOwn(TYPES_CONNUS, x) ? (x as TypeAnnonce) : 'Echange';
}

/** Prépare titre et description à partir d'une phrase. */
export function preparer(idee: string, t: TypeAnnonce) {
  const propre = idee.trim().replace(/\s+/g, ' ');
  const sansDebut = propre.replace(/^(je\s+(donne|propose|échange|echange|cherche)\s+)/i, '');
  const titre = (sansDebut.charAt(0).toUpperCase() + sansDebut.slice(1)).replace(/[.!]+$/, '').slice(0, 60);
  const fin = t === 'Don'
    ? 'En bon état. À donner gratuitement, à venir récupérer.'
    : t === 'Service'
      ? 'En bon état. Je propose ce coup de main en échange d’un service ou d’un objet.'
      : t === 'Recherche'
        ? 'Si vous pouvez m’aider, faites-moi une proposition.'
        : 'En bon état. Je l’échange volontiers contre un objet ou un service : faites-moi une proposition.';
  const description = `${propre.charAt(0).toUpperCase() + propre.slice(1).replace(/[.!]*$/, '.')} ${fin} Contactez-moi par la messagerie GORETROC.`;
  return { titre, description: description.slice(0, 2000) };
}
