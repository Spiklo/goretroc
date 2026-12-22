import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { GlassCard } from './Glass';
import { Annonce, contrepartie, ICONE_CATEGORIE, labelType } from '@/data/annonces';
import { useFavoris } from '@/state/favoris';
import { colors, radius, space, type } from '@/theme';
import { useColonnes } from '@/lib/ecranLarge';

export function AnnonceCard({ annonce, distance }: { annonce: Annonce; distance?: number | null }) {
  const { estFavori, basculer } = useFavoris();
  const fav = estFavori(annonce.id);
  const photo = annonce.photos[0];
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/annonce/[id]', params: { id: annonce.id } })}
      style={({ pressed }) => [styles.wrap, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      accessibilityRole="button"
      accessibilityLabel={annonce.titre}
    >
      <GlassCard style={{ flex: 1 }}>
        <LinearGradient colors={['#F4F6FB', '#D2D8E3']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.visuel}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <Ionicons name={ICONE_CATEGORIE[annonce.categorie] ?? 'cube-outline'} size={38} color={colors.accentDark} />
          )}
          <View style={styles.pill}>
            <Text style={styles.pillText}>{labelType(annonce.type).toUpperCase()}</Text>
          </View>
          <Pressable
            onPress={() => basculer(annonce.id)}
            hitSlop={10}
            style={styles.coeur}
            accessibilityLabel={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          >
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={18} color={fav ? colors.danger : colors.text} />
          </Pressable>
        </LinearGradient>
        <Text style={styles.titre} numberOfLines={2}>{annonce.titre}</Text>
        <Text style={styles.lieu} numberOfLines={1}>{annonce.ville}{distance != null ? ` · ${distance < 1 ? '< 1' : distance.toFixed(distance < 10 ? 1 : 0).replace('.', ',')} km` : ''}</Text>
        <Text style={styles.contrepartie} numberOfLines={1}>{contrepartie(annonce.type)}</Text>
      </GlassCard>
    </Pressable>
  );
}

/** Grille d'annonces : 2 colonnes sur téléphone, 4 ou 5 sur grand écran. */
export function GrilleAnnonces({ annonces, distanceDe }: { annonces: Annonce[]; distanceDe?: (a: Annonce) => number | null }) {
  const n = useColonnes();
  const lignes: Annonce[][] = [];
  for (let i = 0; i < annonces.length; i += n) lignes.push(annonces.slice(i, i + n));
  return (
    <>
      {lignes.map((ligne) => (
        <View key={ligne[0].id} style={styles.ligne}>
          {ligne.map((a) => <AnnonceCard key={a.id} annonce={a} distance={distanceDe ? distanceDe(a) : null} />)}
          {Array.from({ length: n - ligne.length }, (_, k) => <View key={k} style={{ flex: 1 }} />)}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  ligne: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  visuel: {
    height: 128, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
    marginBottom: space.md, overflow: 'hidden',
  },
  pill: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3,
  },
  pillText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8, color: colors.accentDark },
  coeur: {
    position: 'absolute', top: 6, right: 6, width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center',
  },
  titre: { ...type.headline, fontSize: 15, minHeight: 40 },
  lieu: { ...type.small, marginTop: 4 },
  contrepartie: { marginTop: 6, fontSize: 14, fontWeight: '700', color: colors.accent },
});
