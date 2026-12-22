import { Platform, useWindowDimensions } from 'react-native';

/** Largeur maximale du contenu en mode site (grand écran). */
export const LARGEUR_SITE = 1180;

/** Vrai dans un navigateur d'ordinateur ou de tablette (≥ 900 px) : mise en page « site » façon petites annonces. */
export function useEcranLarge() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}

/** Nombre de colonnes de la grille d'annonces selon la largeur. */
export function useColonnes() {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 900) return 2;
  return width >= 1250 ? 5 : 4;
}
