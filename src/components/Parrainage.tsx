import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { GlassCard, GradientButton } from './Glass';
import { mesFilleuls } from '@/data/avis';
import { lienParrainage } from '@/lib/parrainage';
import { partagerTexte } from '@/lib/partage';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

/** Carte « Invite un voisin » du profil : lien personnel et nombre de voisins inscrits grâce à lui. */
export function Parrainage() {
  const { profil } = useSession();
  const [nb, setNb] = useState<number | null>(null);
  useFocusEffect(useCallback(() => { if (profil) mesFilleuls().then(setNb).catch(() => {}); }, [profil]));
  if (!profil) return null;
  const inviter = () => partagerTexte(`Je troque et je donne entre voisins sur GORETROC, rejoins-moi : ${lienParrainage(profil.username)}`);
  return (
    <GlassCard strong style={{ marginTop: space.xl }}>
      <View style={styles.tete}>
        <View style={styles.rond}><Ionicons name="people" size={22} color={colors.marqueFonce} /></View>
        <View style={{ flex: 1 }}>
          <Text style={type.headline}>Invite un voisin</Text>
          <Text style={type.small}>{nb == null ? ' ' : nb === 0 ? 'Personne encore : lance-toi !' : `${nb} voisin${nb > 1 ? 's' : ''} inscrit${nb > 1 ? 's' : ''} grâce à toi`}</Text>
        </View>
      </View>
      <Text style={[type.body, { marginVertical: space.md }]}>Plus il y a de voisins, plus il y a d’objets à échanger près de chez toi. Dès ton premier parrainage, ton profil affiche le badge « Ambassadeur ».</Text>
      <GradientButton label="Partager mon lien d’invitation" onPress={inviter} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  tete: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rond: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.marquePale, alignItems: 'center', justifyContent: 'center' },
});
