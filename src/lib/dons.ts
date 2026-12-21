import { Linking, Platform } from 'react-native';

/**
 * Lien de paiement Stripe « Soutenir GORETROC » — même mode de paiement qu'Échangeo.
 * Provisoire : lien d'Échangeo, à remplacer par un lien Stripe « Soutenir GORETROC ».
 */
export const LIEN_DON = 'https://buy.stripe.com/cNi9AM3D2dIb82NcSD1Jm01';

/**
 * Comme dans Échangeo, le don par Stripe n'est proposé que sur le site (navigateur) :
 * dans l'app iPhone, Apple impose son achat intégré pour les dons au développeur.
 */
export const donStripePossible = Platform.OS === 'web' && !!LIEN_DON;

export function ouvrirDon() {
  if (Platform.OS === 'web') window.open(LIEN_DON, '_blank', 'noopener');
  else Linking.openURL(LIEN_DON);
}
