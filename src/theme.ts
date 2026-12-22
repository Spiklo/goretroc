// Thème clair GORETROC « Glace & Menthe aurore » : verre glacé + une seule couleur vive pour les actions.
// Ancien libellé : « verre glacé » (verre givré sur fond gris-bleu froid), comme l'icône GT.
export const colors = {
  // fond gris-bleu froid
  bgTop: '#E4E7EE',
  bgMid: '#CDD2DC',
  bgBottom: '#BCC1CC',
  auroraMint: '#FFFFFF', // halo de lumière haut-gauche
  auroraSky: '#E9EFF8', // halo bleuté
  auroraLilac: '#A7B0C1', // ombre froide en bas

  // verre givré
  glass: 'rgba(240,244,252,0.38)',
  glassStrong: 'rgba(246,249,255,0.58)',
  glassBorder: 'rgba(255,255,255,0.98)',
  glassEdgeDark: 'rgba(92,102,122,0.28)',
  glassShadow: '#3A4356',

  // accent ardoise
  accent: '#2E3647',
  accentDark: '#1E2533',
  // dégradé « glace » des boutons, puces actives et avatars (texte foncé dessus)
  gradient: ['#FFFFFF', '#EEF2F9', '#D3D9E4'] as const,
  onIce: '#1E2533',

  // « Menthe aurore » : la couleur des actions (déposer, contacter, proposer un échange)
  mint: '#14B8A6',
  mintDark: '#0B7F73',
  mintSoft: '#E3F8F4',
  action: ['#3BE0BE', '#14B8A6', '#0E9FB5'] as const,
  onAction: '#FFFFFF',

  // texte
  text: '#1E2533',
  textSoft: '#4A5366',
  textMuted: '#555E70',
  white: '#FFFFFF',
  danger: '#D93F4C',
};

export const radius = { sm: 12, md: 18, lg: 28, xl: 36, pill: 999 };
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
  shadowColor: colors.glassShadow,
  shadowOpacity: 0.22,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 14 },
  elevation: 6,
};
