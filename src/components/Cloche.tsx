import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { pastille } from '@/lib/notifications';
import { useNotifications } from '@/state/notifications';
import { colors } from '@/theme';

/** Petit rond rouge avec le nombre de notifications non lues. */
export function Pastille({ nombre, decalage = -4 }: { nombre: number; decalage?: number }) {
  const texte = pastille(nombre);
  if (!texte) return null;
  return <View style={[styles.pastille, { right: decalage }]} pointerEvents="none"><Text style={styles.texte}>{texte}</Text></View>;
}

/** Cloche de l'accueil : ouvre les notifications. */
export function Cloche() {
  const { nonLues } = useNotifications();
  return (
    <Pressable onPress={() => router.push('/notifications')} style={styles.cloche} accessibilityRole="button"
      accessibilityLabel={nonLues > 0 ? `Notifications, ${nonLues} non lue${nonLues > 1 ? 's' : ''}` : 'Notifications'}>
      <Ionicons name={nonLues > 0 ? 'notifications' : 'notifications-outline'} size={24} color={colors.text} />
      <Pastille nombre={nonLues} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cloche: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.carte, borderWidth: 1, borderColor: colors.bord },
  pastille: {
    position: 'absolute', top: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger,
  },
  texte: { color: colors.white, fontSize: 11, fontWeight: '800' },
});
