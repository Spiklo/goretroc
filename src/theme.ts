type Palette = Record<
  'fond' | 'marque' | 'surMarque' | 'marqueFonce' | 'marquePale' | 'marqueVoile' | 'hero' | 'surHero' | 'heroBouton' | 'surHeroBouton'
  | 'bord' | 'vignette' | 'nuit' | 'surNuit' | 'avatar' | 'surAvatar' | 'accent' | 'accentDark' | 'text' | 'textSoft' | 'textMuted' | 'ombre' | 'danger',
  string
>;
const palettes: Record<string, Palette> = {
  soleil: {
    fond: '#F4F6FC', marque: '#FFC629', surMarque: '#141B41', marqueFonce: '#2A45C9', marquePale: '#E6EBFF', marqueVoile: 'rgba(42,69,201,0.20)',
    hero: '#FFC629', surHero: '#141B41', heroBouton: '#141B41', surHeroBouton: '#FFFFFF',
    bord: '#DDE2F0', vignette: '#E6EBFF', nuit: '#2A45C9', surNuit: '#FFC629', avatar: '#2A45C9', surAvatar: '#FFFFFF',
    accent: '#141B41', accentDark: '#141B41', text: '#141B41', textSoft: '#434B6E', textMuted: '#5B6385', ombre: '#141B41', danger: '#C8202F',
  },
  corail: {
    fond: '#FFF4F0', marque: '#FF6B3D', surMarque: '#2B0F33', marqueFonce: '#7A2482', marquePale: '#FBE3F1', marqueVoile: 'rgba(122,36,130,0.18)',
    hero: '#FF6B3D', surHero: '#2B0F33', heroBouton: '#2B0F33', surHeroBouton: '#FFFFFF',
    bord: '#F3DCD6', vignette: '#FFE1D6', nuit: '#5B1A66', surNuit: '#FF9A78', avatar: '#5B1A66', surAvatar: '#FFFFFF',
    accent: '#2B0F33', accentDark: '#2B0F33', text: '#2B0F33', textSoft: '#5A4360', textMuted: '#705A75', ombre: '#2B0F33', danger: '#B8152E',
  },
  cobalt: {
    fond: '#F3F3FD', marque: '#4A32F0', surMarque: '#FFFFFF', marqueFonce: '#3B23D6', marquePale: '#E7E4FF', marqueVoile: 'rgba(74,50,240,0.20)',
    hero: '#4A32F0', surHero: '#FFFFFF', heroBouton: '#D2FA4B', surHeroBouton: '#15103F',
    bord: '#DEDCF3', vignette: '#E7E4FF', nuit: '#15103F', surNuit: '#D2FA4B', avatar: '#D2FA4B', surAvatar: '#15103F',
    accent: '#15103F', accentDark: '#15103F', text: '#15103F', textSoft: '#474266', textMuted: '#615C80', ombre: '#15103F', danger: '#CC1F3B',
  },
};
const choix = (globalThis as { __THEME?: string }).__THEME ?? 'soleil';
export const colors = { ...palettes[choix], carte: '#FFFFFF', champ: '#FFFFFF', barre: 'rgba(255,255,255,0.95)', white: '#FFFFFF', etoile: '#F5B301' };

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
