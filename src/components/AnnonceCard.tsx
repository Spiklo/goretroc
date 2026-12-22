import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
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
      <View style={styles.carte}>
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
      </View>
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
  carte: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: radius.lg, padding: 8, paddingBottom: space.md,
    borderWidth: 1, borderColor: 'rgba(92,102,122,0.12)',
    shadowColor: colors.glassShadow, shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  ligne: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  visuel: {
    aspectRatio: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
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
  titre: { ...type.headline, fontSize: 15, minHeight: 40, paddingHorizontal: 4 },
  lieu: { ...type.small, marginTop: 4, paddingHorizontal: 4 },
  contrepartie: { marginTop: 6, fontSize: 14, fontWeight: '800', color: colors.mintDark, paddingHorizontal: 4 },
});

/** Petite carte pour les rangées qui défilent (autres annonces du membre, annonces similaires, vus récemment). */
export function MiniAnnonce({ annonce }: { annonce: Annonce }) {
  const photo = annonce.photos[0];
  return (
    <Pressable onPress={() => router.push({ pathname: '/annonce/[id]', params: { id: annonce.id } })} style={mini.carte}
      accessibilityRole="button" accessibilityLabel={annonce.titre}>
      <View style={mini.visuel}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
          <Ionicons name={ICONE_CATEGORIE[annonce.categorie] ?? 'cube-outline'} size={30} color={colors.accentDark} />
        )}
      </View>
      <Text style={mini.titre} numberOfLines={2}>{annonce.titre}</Text>
      <Text style={mini.contrepartie} numberOfLines={1}>{contrepartie(annonce.type)}</Text>
      <Text style={mini.lieu} numberOfLines={1}>{annonce.ville}</Text>
    </Pressable>
  );
}

/** Rangée horizontale titrée de petites cartes. */
export function RangeeAnnonces({ titre, annonces }: { titre: string; annonces: Annonce[] }) {
  if (!annonces.length) return null;
  return (
    <View style={{ marginTop: space.xl }}>
      <Text style={[type.title, { fontSize: 19, marginBottom: space.md }]}>{titre}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingRight: space.lg }}>
        {annonces.map((a) => <MiniAnnonce key={a.id} annonce={a} />)}
      </ScrollView>
    </View>
  );
}

const mini = StyleSheet.create({
  carte: { width: 150 },
  visuel: { width: 150, height: 150, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#E6E9EF', alignItems: 'center', justifyContent: 'center' },
  titre: { marginTop: 6, fontSize: 14, fontWeight: '600', color: colors.text, minHeight: 36 },
  contrepartie: { fontSize: 14, fontWeight: '800', color: colors.mintDark, marginTop: 2 },
  lieu: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
