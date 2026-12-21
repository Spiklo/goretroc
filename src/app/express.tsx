import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { Annonce, contrepartie, ICONE_CATEGORIE, labelType, rechercherAnnonces } from '@/data/annonces';
import { useBlocages } from '@/state/blocages';
import { useFavoris } from '@/state/favoris';
import { colors, radius, space, type } from '@/theme';

/** Troc Express : les annonces d'échange une par une, comme dans Échangeo. */
export default function TrocExpress() {
  const { bloques } = useBlocages();
  const { estFavori, basculer } = useFavoris();
  const [liste, setListe] = useState<Annonce[] | null>(null);
  const [i, setI] = useState(0);

  useEffect(() => {
    Promise.all([rechercherAnnonces({ type: 'Echange' }), rechercherAnnonces({ type: 'Service' })])
      .then(([a, b]) => setListe([...a, ...b].filter((x) => !bloques.includes(x.user_id)).sort(() => Math.random() - 0.5)))
      .catch(() => setListe([]));
  }, [bloques]);

  const ad = liste && liste.length ? liste[i % liste.length] : null;

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="UNE ANNONCE À LA FOIS" titre="Troc Express" />
      {liste === null ? <ActivityIndicator color={colors.accent} /> : !ad ? (
        <Prochainement icone="flash-outline" titre="Aucune annonce d’échange" texte="Reviens bientôt, ou publie la première !" />
      ) : (
        <GlassCard strong>
          {ad.photos[0] ? (
            <Image source={{ uri: ad.photos[0] }} style={styles.visuel} resizeMode="cover" />
          ) : (
            <LinearGradient colors={['#F4F6FB', '#DDE2EB', '#C6CCD8']} style={[styles.visuel, styles.centre]}>
              <Ionicons name={ICONE_CATEGORIE[ad.categorie] ?? 'cube-outline'} size={64} color={colors.accentDark} />
            </LinearGradient>
          )}
          <Text style={[type.caption, { marginTop: space.lg }]}>{labelType(ad.type).toUpperCase()} · {ad.ville.toUpperCase()}</Text>
          <Text style={[type.title, { marginTop: 4 }]}>{ad.titre}</Text>
          <Text style={styles.contre}>{contrepartie(ad.type)}</Text>
          <Text style={[type.body, { marginTop: space.sm }]} numberOfLines={4}>{ad.description}</Text>
          <View style={{ gap: space.md, marginTop: space.lg }}>
            <GradientButton label={estFavori(ad.id) ? 'Dans mes favoris' : 'Je suis intéressé(e)'} onPress={() => { if (!estFavori(ad.id)) basculer(ad.id); }} />
            <GlassButton label="Voir l’annonce" onPress={() => router.push({ pathname: '/annonce/[id]', params: { id: ad.id } })} />
            <GlassButton label="Annonce suivante" onPress={() => setI((n) => n + 1)} />
          </View>
          <Text style={[type.small, { textAlign: 'center', marginTop: space.md }]}>{(i % liste!.length) + 1} / {liste!.length}</Text>
        </GlassCard>
      )}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  visuel: { width: '100%', height: 240, borderRadius: radius.lg, backgroundColor: '#E1E4E8' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  contre: { marginTop: space.sm, fontSize: 18, fontWeight: '800', color: colors.accent },
});
