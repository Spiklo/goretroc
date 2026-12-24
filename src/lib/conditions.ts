/**
 * L'accord d'un membre est-il à jour ? Les versions sont des dates AAAA-MM-JJ,
 * donc l'ordre alphabétique est aussi l'ordre du temps.
 * Une version plus récente que celle de l'app est valable : le membre a pu
 * accepter les nouvelles conditions sur un autre appareil, déjà à jour.
 */
export function conditionsAJour(acceptee: string | null | undefined, actuelle: string): boolean {
  if (!acceptee || !/^\d{4}-\d{2}-\d{2}$/.test(acceptee)) return false;
  return acceptee >= actuelle;
}
