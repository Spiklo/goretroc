export type TypeNotification = 'message' | 'favorite' | 'nearby';

export type Notification = {
  id: string; type: TypeNotification; titre: string; detail: string | null;
  annonceId: string | null; conversationId: string | null; lue: boolean; le: string;
};

export type Reglages = { messages: boolean; favoris: boolean; ville: boolean; nomVille: string | null };

/** Tant qu'un membre n'a rien enregistré : messages et favoris, et aucune ville suivie. */
export const REGLAGES_DEPART: Reglages = { messages: true, favoris: true, ville: true, nomVille: null };

/** L'app n'affiche rien de plus ancien ; la base l'efface à la notification suivante. */
export const JOURS_GARDES = 90;
export const debutConservation = (maintenant: number) => new Date(maintenant - JOURS_GARDES * 86_400_000).toISOString();

/** Texte de la pastille : rien à zéro, « 9+ » au-delà de neuf. */
export const pastille = (n: number): string | undefined => (n <= 0 ? undefined : n > 9 ? '9+' : String(n));

/** Page à ouvrir quand on touche une notification, ou null si elle ne mène plus nulle part. */
export function cible(n: Pick<Notification, 'type' | 'annonceId' | 'conversationId'>) {
  if (n.type === 'message') return n.conversationId ? { pathname: '/conversation/[id]' as const, params: { id: n.conversationId } } : null;
  return n.annonceId ? { pathname: '/annonce/[id]' as const, params: { id: n.annonceId } } : null;
}
