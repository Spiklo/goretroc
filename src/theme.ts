// Thème « Soleil » : jaune pour les actions, bleu pour les repères, cartes blanches sur fond clair.
// Toutes les couleurs de l'app partent d'ici ; tests/theme.test.mjs vérifie que les textes restent lisibles.
export const colors = {
  fond: '#F4F6FC',
  carte: '#FFFFFF',
  champ: '#FFFFFF',
  barre: 'rgba(255,255,255,0.95)', // barres posées par-dessus le contenu
  bord: '#DDE2F0',
  ombre: '#141B41',

  // jaune : boutons et grande carte d'accueil, toujours avec un texte bleu nuit
  marque: '#FFC629',
  surMarque: '#141B41',
  hero: '#FFC629',
  surHero: '#141B41',
  heroBouton: '#141B41',
  surHeroBouton: '#FFFFFF',

  // bleu : textes mis en avant, éléments choisis, avatars, tuiles de catégories
  marqueFonce: '#2A45C9',
  marquePale: '#E6EBFF',
  marqueVoile: 'rgba(42,69,201,0.20)',
  vignette: '#E6EBFF', // à la place d'une photo absente
  avatar: '#2A45C9',
  surAvatar: '#FFFFFF',
  nuit: '#2A45C9',
  surNuit: '#FFC629',

  // texte
  accent: '#141B41',
  accentDark: '#141B41',
  text: '#141B41',
  textSoft: '#434B6E',
  textMuted: '#5B6385',
  white: '#FFFFFF',
  danger: '#C8202F',
  etoile: '#F5B301',
};

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const type = {
  display: { fontSize: 34, fontWeight: '800' as const, letterSpacing: -0.8, color: colors.text },
  title: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.4, color: colors.text },
  headline: { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, lineHeight: 21, color: colors.textSoft },
  caption: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.2, color: colors.textMuted },
  small: { fontSize: 13, color: colors.textMuted },
};

export const shadow = {
  shadowColor: colors.ombre,
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};
