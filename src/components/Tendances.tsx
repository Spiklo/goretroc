import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Annonce, CATEGORIES, Categorie, ICONE_CATEGORIE } from '@/data/annonces';
import { useEcranLarge } from '@/lib/ecranLarge';
import { colors, radius, space, type } from '@/theme';

/**
 * « Tendances » : grandes tuiles photo par catégorie, les plus actives d'abord.
 * La photo vient de l'annonce la plus récente de la catégorie.
 */
export function Tendances({ annonces, onChoisir }: { annonces: Annonce[]; onChoisir: (c: Categorie) => void }) {
  const large = useEcranLarge();
  const stats = CATEGORIES.map((c) => {
    const liste = annonces.filter((a) => a.categorie === c);
    return { c, nb: liste.length, photo: liste.find((a) => a.photos[0])?.photos[0] };
  }).sort((a, b) => b.nb - a.nb || Number(!!b.photo) - Number(!!a.photo)).slice(0, large ? 8 : 6);
  const parLigne = large ? 4 : 2;
  const lignes: (typeof stats)[] = [];
  for (let i = 0; i < stats.length; i += parLigne) lignes.push(stats.slice(i, i + parLigne));

  return (
    <View style={{ marginBottom: space.xl }}>
      <Text style={type.caption}>CE QUI BOUGE PRÈS DE CHEZ TOI</Text>
      <Text style={[type.title, { marginBottom: space.md }]}>Tendances</Text>
      {lignes.map((l) => (
        <View key={l[0].c} style={styles.ligne}>
          {l.map((t) => (
            <Pressable key={t.c} onPress={() => onChoisir(t.c)} style={styles.tuile} accessibilityRole="button" accessibilityLabel={`Voir ${t.c}`}>
              {t.photo ? <Image source={{ uri: t.photo }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
                <LinearGradient colors={['#1A3B42', '#0B1D24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.centre]}>
                  <Ionicons name={ICONE_CATEGORIE[t.c]} size={40} color="#7FE8D3" />
                </LinearGradient>
              )}
              <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
              <View style={styles.texte}>
                <Text style={styles.nom}>{t.c}</Text>
                {t.nb ? <Text style={styles.nb}>{t.nb} annonce{t.nb > 1 ? 's' : ''}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  tuile: { flex: 1, aspectRatio: 1.15, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#0B1D24' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  texte: { position: 'absolute', left: 12, right: 12, bottom: 10 },
  nom: { color: colors.white, fontSize: 17, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 6 },
  nb: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', marginTop: 2 },
});
