import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '@/theme';

/** Pastille à toucher (catégorie, type d'annonce, rayon) ; la pastille choisie est pleine. */
export function Puce({ actif, label, onPress }: { actif: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }}
      style={[styles.puce, actif && styles.active]}>
      <Text style={[styles.texte, actif && styles.texteActif]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  puce: { minHeight: 44, justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: 16, backgroundColor: colors.marquePale },
  active: { backgroundColor: colors.marqueFonce },
  texte: { fontSize: 15, fontWeight: '600', color: colors.marqueFonce },
  texteActif: { color: colors.white, fontWeight: '800' },
});
