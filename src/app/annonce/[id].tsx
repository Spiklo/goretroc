import { useCallback, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Dimensions, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ecran } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { Annonce, contrepartie, ICONE_CATEGORIE, labelType, lireAnnonce, quand, supprimerAnnonce } from '@/data/annonces';
import { messageErreur } from '@/lib/supabase';
import { useFavoris } from '@/state/favoris';
import { useSession } from '@/state/session';
import { useBlocages } from '@/state/blocages';
import { ouvrirConversation } from '@/data/messagerie';
import { Pressable } from 'react-native';
import { colors, radius, space, type } from '@/theme';

const LARGEUR = Dimensions.get('window').width - space.xl * 2;

export default function FicheAnnonce() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useSession();
  const { estFavori, basculer } = useFavoris();
  const { bloquer } = useBlocages();
  const [ouverture, setOuverture] = useState(false);
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');

  useFocusEffect(useCallback(() => {
    if (!id) return;
    lireAnnonce(id).then(setAnnonce).catch((e) => setErreur(messageErreur(e))).finally(() => setChargement(false));
  }, [id]));

  if (chargement) return <Ecran><ActivityIndicator style={{ marginTop: 140 }} color={colors.accent} /></Ecran>;
  if (!annonce) {
    return (
      <Ecran>
        <View style={{ height: 80 }} />
        <GlassCard><Text style={[type.title, { textAlign: 'center' }]}>{erreur || 'Annonce introuvable'}</Text></GlassCard>
      </Ecran>
    );
  }

  const fav = estFavori(annonce.id);
  const estAMoi = profil?.id === annonce.user_id;

  async function contacter() {
    if (!profil) { router.push('/connexion'); return; }
    setOuverture(true);
    try {
      const conv = await ouvrirConversation(annonce!.id, profil.id, annonce!.user_id);
      router.push({ pathname: '/conversation/[id]', params: { id: conv } });
    } catch (e) { alerte('Contact impossible', messageErreur(e)); }
    finally { setOuverture(false); }
  }

  function bloquerAuteur() {
    if (!profil) { router.push('/connexion'); return; }
    alerte(`Bloquer ${annonce!.auteur} ?`, 'Tu ne verras plus ses annonces ni ses messages.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Bloquer', style: 'destructive', onPress: async () => {
        try { await bloquer(annonce!.user_id); router.back(); } catch (e) { alerte('Blocage impossible', messageErreur(e)); }
      } },
    ]);
  }

  function retirer() {
    alerte('Supprimer l’annonce', 'Elle et ses photos seront effacées définitivement.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        try { await supprimerAnnonce(annonce!.user_id, annonce!.id); router.back(); }
        catch (e) { alerte('Suppression impossible', messageErreur(e)); }
      } },
    ]);
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      {annonce.photos.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.photos}>
          {annonce.photos.map((u) => (
            <Image key={u} source={{ uri: u }} style={styles.photo} resizeMode="cover" accessibilityLabel={annonce.titre} />
          ))}
        </ScrollView>
      ) : (
        <LinearGradient colors={['#F4F6FB', '#DDE2EB', '#C6CCD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.visuel}>
          <Ionicons name={ICONE_CATEGORIE[annonce.categorie] ?? 'cube-outline'} size={72} color={colors.accentDark} />
        </LinearGradient>
      )}
      {annonce.photos.length > 1 ? <Text style={[type.small, { textAlign: 'center', marginBottom: space.md }]}>Fais glisser pour voir les {annonce.photos.length} photos</Text> : null}

      <GlassCard strong>
        <Text style={type.caption}>{labelType(annonce.type).toUpperCase()} · {annonce.categorie.toUpperCase()}</Text>
        <Text style={[type.title, { marginTop: 6 }]}>{annonce.titre}</Text>
        <Text style={styles.contrepartie}>{contrepartie(annonce.type)}</Text>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={15} color={colors.textMuted} />
          <Text style={type.small}>{annonce.ville}{annonce.codePostal ? ` (${annonce.codePostal})` : ''} · {quand(annonce.creeLe)}</Text>
        </View>
        <Text style={[type.body, { marginTop: space.lg }]}>{annonce.description}</Text>
        {annonce.recherche ? (
          <View style={styles.recherche}>
            <Text style={[type.small, { fontWeight: '700', color: colors.text }]}>En échange, je cherche</Text>
            <Text style={type.body}>{annonce.recherche}</Text>
          </View>
        ) : null}

        <View style={styles.auteur}>
          <LinearGradient colors={colors.gradient} style={styles.avatar}>
            <Text style={styles.avatarTexte}>{annonce.auteur.charAt(0).toUpperCase()}</Text>
          </LinearGradient>
          <View>
            <Text style={type.small}>Proposée par</Text>
            <Text style={type.headline}>{estAMoi ? 'Toi' : annonce.auteur}</Text>
          </View>
        </View>

        <View style={{ gap: space.md, marginTop: space.xl }}>
          {estAMoi ? (
            <>
              <GradientButton label="Modifier mon annonce" onPress={() => router.push({ pathname: '/modifier/[id]', params: { id: annonce.id } })} />
              <GlassButton label="Supprimer mon annonce" onPress={retirer} />
              {annonce.statut === 'paused' ? (
                <Text style={[type.small, { textAlign: 'center' }]}>Cette annonce est masquée en attendant l’examen d’un signalement.</Text>
              ) : null}
            </>
          ) : (
            <>
              {ouverture ? <ActivityIndicator color={colors.accent} /> : <GradientButton label="Contacter" onPress={contacter} />}
              <GlassButton label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} onPress={() => basculer(annonce.id)} />
              <View style={styles.securite}>
                <Pressable onPress={() => profil ? router.push({ pathname: '/signaler', params: { annonce: annonce.id, membre: annonce.user_id } }) : router.push('/connexion')}
                  style={styles.lienSecu} accessibilityRole="button">
                  <Ionicons name="flag-outline" size={16} color={colors.textSoft} />
                  <Text style={styles.lienTexte}>Signaler l’annonce</Text>
                </Pressable>
                <Pressable onPress={bloquerAuteur} style={styles.lienSecu} accessibilityRole="button">
                  <Ionicons name="ban-outline" size={16} color={colors.textSoft} />
                  <Text style={styles.lienTexte}>Bloquer le membre</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </GlassCard>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  photos: { borderRadius: radius.xl, marginBottom: space.md, height: 280 },
  photo: { width: LARGEUR, height: 280, borderRadius: radius.xl, backgroundColor: '#E1E4E8' },
  visuel: { height: 240, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg },
  contrepartie: { marginTop: space.sm, fontSize: 20, fontWeight: '800', color: colors.accent },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.sm },
  recherche: { marginTop: space.lg, padding: space.md, borderRadius: radius.md, backgroundColor: 'rgba(30,34,40,0.05)', gap: 4 },
  auteur: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl,
    paddingTop: space.lg, borderTopWidth: 1, borderTopColor: 'rgba(16,35,29,0.08)',
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  securite: { flexDirection: 'row', justifyContent: 'space-around', marginTop: space.xs },
  lienSecu: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 6 },
  lienTexte: { fontSize: 14, color: colors.textSoft, fontWeight: '600' },
  avatarTexte: { color: colors.onIce, fontSize: 18, fontWeight: '800' },
});
