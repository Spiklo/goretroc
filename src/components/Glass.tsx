import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radius, shadow, space } from '@/theme';

/** Fond uni de tous les écrans. */
export function AuroraBackground({ children }: { children?: ReactNode }) {
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.fond }]}>{children}</View>;
}

/** Carte blanche ; « hero » = grande carte à la couleur de GORETROC. */
export function GlassCard({
  children,
  style,
  hero,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** gardé pour les écrans existants : toutes les cartes sont maintenant pleines */
  strong?: boolean;
  hero?: boolean;
}) {
  return (
    <View style={[styles.carteOmbre, style]}>
      <View style={[styles.carte, hero && styles.carteHero]}>{children}</View>
    </View>
  );
}

/** Bouton principal, à la couleur de GORETROC ; « surHero » quand il est posé sur la carte colorée. */
export function GradientButton({ label, onPress, surHero }: { label: string; onPress?: () => void; surHero?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.bouton, surHero && { backgroundColor: colors.heroBouton }, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
      <Text style={[styles.boutonTexte, surHero && { color: colors.surHeroBouton }]}>{label}</Text>
    </Pressable>
  );
}

/** Bouton secondaire : blanc, avec un contour. */
export function GlassButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.boutonSecondaire, pressed && { opacity: 0.7 }]}>
      <Text style={styles.boutonSecondaireTexte}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carteOmbre: { borderRadius: radius.lg, ...shadow },
  carte: { flexGrow: 1, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.bord, backgroundColor: colors.carte, padding: space.lg },
  carteHero: { backgroundColor: colors.hero, borderColor: colors.hero, borderRadius: radius.xl, padding: space.xl },
  bouton: { borderRadius: radius.pill, minHeight: 50, paddingVertical: 14, paddingHorizontal: space.xl, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.marque },
  boutonTexte: { color: colors.surMarque, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  boutonSecondaire: { borderRadius: radius.pill, minHeight: 50, paddingVertical: 13, paddingHorizontal: space.xl, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.carte, borderWidth: 1.5, borderColor: colors.accent },
  boutonSecondaireTexte: { color: colors.accent, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
