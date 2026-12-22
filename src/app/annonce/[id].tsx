import type React from 'react';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground, GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { RangeeAnnonces } from '@/components/AnnonceCard';
import {
  Annonce, annoncesDuMembre, annoncesSimilaires, contrepartie, ICONE_CATEGORIE, infosMembre, labelType, lireAnnonce, quand, supprimerAnnonce,
} from '@/data/annonces';
import { ouvrirConversation } from '@/data/messagerie';
import { Avis, avisDuMembre, ProfilPublic, profilPublic } from '@/data/avis';
import { CarteZone } from '@/components/CarteZone';
import { alerte } from '@/lib/alerte';
import { LIEN_SITE, partagerTexte } from '@/lib/partage';
import { ajouterVu } from '@/lib/vus';
import { useEcranLarge } from '@/lib/ecranLarge';
import { messageErreur } from '@/lib/supabase';
import { useFavoris } from '@/state/favoris';
import { useSession } from '@/state/session';
import { useBlocages } from '@/state/blocages';
import { colors, radius, space, type } from '@/theme';

function Badge({ icone, texte }: { icone: React.ComponentProps<typeof Ionicons>['name']; texte: string }) {
  return (
    <View style={styles.badge}>
      <Ionicons name={icone} size={14} color={colors.mintDark} />
      <Text style={styles.badgeTexte}>{texte}</Text>
    </View>
  );
}

const moisAnnee = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

/** Fiche annonce, sur le modèle des grands sites de petites annonces. */
export default function FicheAnnonce() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useSession();
  const { estFavori, basculer } = useFavoris();
  const { bloquer } = useBlocages();
  const large = useEcranLarge();
  const [ouverture, setOuverture] = useState(false);
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [largeurPhoto, setLargeurPhoto] = useState(0);
  const [indexPhoto, setIndexPhoto] = useState(0);
  const [membre, setMembre] = useState<{ depuis: string | null; nbAnnonces: number } | null>(null);
  const [autres, setAutres] = useState<Annonce[]>([]);
  const [similaires, setSimilaires] = useState<Annonce[]>([]);
  const [pub, setPub] = useState<ProfilPublic | null>(null);
  const [avis, setAvis] = useState<Avis[]>([]);

  useFocusEffect(useCallback(() => {
    if (!id) return;
    lireAnnonce(id).then((a) => {
      setAnnonce(a);
      if (!a) return;
      ajouterVu(a.id);
      infosMembre(a.user_id).then(setMembre).catch(() => {});
      annoncesDuMembre(a.user_id, a.id).then(setAutres).catch(() => {});
      annoncesSimilaires(a).then(setSimilaires).catch(() => {});
      profilPublic(a.user_id).then(setPub).catch(() => {});
      avisDuMembre(a.user_id).then(setAvis).catch(() => {});
    }).catch((e) => setErreur(messageErreur(e))).finally(() => setChargement(false));
  }, [id]));

  if (chargement || !annonce) {
    return (
      <View style={{ flex: 1 }}>
        <AuroraBackground />
        {chargement ? <ActivityIndicator style={{ marginTop: 160 }} color={colors.mint} /> : (
          <View style={{ padding: space.xl, paddingTop: 120 }}>
            <GlassCard><Text style={[type.title, { textAlign: 'center' }]}>{erreur || 'Annonce introuvable'}</Text></GlassCard>
          </View>
        )}
      </View>
    );
  }

  const fav = estFavori(annonce.id);
  const estAMoi = profil?.id === annonce.user_id;
  const cherche = annonce.type === 'Recherche';

  async function contacter() {
    if (!profil) { router.push('/connexion'); return; }
    setOuverture(true);
    try {
      const conv = await ouvrirConversation(annonce!.id, profil.id, annonce!.user_id);
      router.push({ pathname: '/conversation/[id]', params: { id: conv } });
    } catch (e) { alerte('Contact impossible', messageErreur(e)); }
    finally { setOuverture(false); }
  }
  const proposer = () => (profil ? router.push({ pathname: '/proposer/[id]', params: { id: annonce.id } }) : router.push('/connexion'));
  const partager = () => partagerTexte(`${annonce.titre} (${contrepartie(annonce.type)}, ${annonce.ville}) sur GORETROC : ${LIEN_SITE}/annonce/${annonce.id}`);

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

  const onScrollPhotos = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (largeurPhoto) setIndexPhoto(Math.round(e.nativeEvent.contentOffset.x / largeurPhoto));
  };

  const infos: [string, string][] = [
    ['Type', labelType(annonce.type)],
    ['Catégorie', annonce.categorie],
    ...(annonce.etat ? [['État', annonce.etat] as [string, string]] : []),
    ['Publiée', quand(annonce.creeLe)],
  ];

  const actions = estAMoi ? (
    <View style={{ gap: space.md }}>
      <GradientButton label="Modifier mon annonce" onPress={() => router.push({ pathname: '/modifier/[id]', params: { id: annonce.id } })} />
      <GlassButton label="Supprimer mon annonce" onPress={retirer} />
      {annonce.statut === 'paused' ? <Text style={[type.small, { textAlign: 'center' }]}>Cette annonce est masquée en attendant l’examen d’un signalement.</Text> : null}
    </View>
  ) : (
    <View style={styles.actions}>
      {!cherche ? (
        <Pressable onPress={proposer} style={styles.btnEchange} accessibilityRole="button">
          <Ionicons name="swap-horizontal" size={18} color={colors.mintDark} />
          <Text style={styles.btnEchangeTexte}>Proposer un échange</Text>
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {ouverture ? <ActivityIndicator color={colors.mint} /> : <GradientButton label={cherche ? 'J’ai ce qu’il faut' : 'Contacter'} onPress={contacter} />}
      </View>
    </View>
  );

  const colonneGauche = (
    <>
      {/* photos avec compteur, partage et favori */}
      <View style={styles.photosCadre} onLayout={(e) => setLargeurPhoto(e.nativeEvent.layout.width)}>
        {annonce.photos.length && largeurPhoto ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScrollPhotos} scrollEventThrottle={32}>
            {annonce.photos.map((u) => (
              <Image key={u} source={{ uri: u }} style={{ width: largeurPhoto, height: '100%' }} resizeMode="cover" accessibilityLabel={annonce.titre} />
            ))}
          </ScrollView>
        ) : (
          <LinearGradient colors={['#F4F6FB', '#DDE2EB', '#C6CCD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.vide}>
            <Ionicons name={ICONE_CATEGORIE[annonce.categorie] ?? 'cube-outline'} size={72} color={colors.accentDark} />
          </LinearGradient>
        )}
        <View style={styles.boutonsPhoto}>
          <Pressable onPress={partager} style={styles.rondPhoto} accessibilityLabel="Partager l’annonce">
            <Ionicons name="share-outline" size={19} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => basculer(annonce.id)} style={styles.rondPhoto} accessibilityLabel={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={19} color={fav ? colors.danger : colors.text} />
          </Pressable>
        </View>
        {annonce.photos.length > 1 ? (
          <View style={styles.compteur}>
            <Ionicons name="camera-outline" size={13} color={colors.white} />
            <Text style={styles.compteurTexte}>{indexPhoto + 1}/{annonce.photos.length}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.bloc}>
        <Text style={type.caption}>{labelType(annonce.type).toUpperCase()} · {annonce.categorie.toUpperCase()}</Text>
        <Text style={[type.title, { marginTop: 6 }]}>{annonce.titre}</Text>
        <Text style={styles.contrepartie}>{contrepartie(annonce.type)}</Text>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={15} color={colors.textMuted} />
          <Text style={type.small}>{annonce.ville}{annonce.codePostal ? ` ${annonce.codePostal}` : ''} · {quand(annonce.creeLe)}</Text>
        </View>
      </View>

      <View style={styles.bloc}>
        <Text style={styles.sousTitre}>Description</Text>
        <Text style={type.body}>{annonce.description}</Text>
        {annonce.recherche ? (
          <View style={styles.recherche}>
            <Text style={[type.small, { fontWeight: '700', color: colors.mintDark }]}>En échange, je cherche</Text>
            <Text style={type.body}>{annonce.recherche}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.bloc}>
        <Text style={styles.sousTitre}>Les informations clés</Text>
        {infos.map(([k, v]) => (
          <View key={k} style={styles.info}>
            <Text style={styles.infoCle}>{k}</Text>
            <Text style={styles.infoValeur}>{v}</Text>
          </View>
        ))}
      </View>

      {annonce.lat != null && annonce.lng != null ? (
        <View style={styles.bloc}>
          <Text style={styles.sousTitre}>Localisation</Text>
          <CarteZone lat={annonce.lat} lng={annonce.lng} ville={annonce.ville} />
        </View>
      ) : null}

      {!cherche ? (
        <View style={styles.bloc}>
          <Text style={styles.sousTitre}>Mode de remise</Text>
          <View style={styles.remise}>
            <Ionicons name="hand-left-outline" size={20} color={colors.mintDark} />
            <View style={{ flex: 1 }}>
              <Text style={type.headline}>Remise en main propre · {annonce.ville}</Text>
              <Text style={[type.small, { marginTop: 2 }]}>Rencontrez-vous dans un lieu public et vérifiez l’objet avant l’échange.</Text>
            </View>
          </View>
        </View>
      ) : null}
    </>
  );

  const carteMembre = (
    <View style={styles.bloc}>
      <Text style={styles.sousTitre}>{cherche ? 'Recherché par' : 'Proposé par'}</Text>
      <View style={styles.auteur}>
        <LinearGradient colors={colors.action} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
          <Text style={styles.avatarTexte}>{annonce.auteur.charAt(0).toUpperCase()}</Text>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={type.headline}>{estAMoi ? 'Toi' : annonce.auteur}</Text>
          <Text style={type.small}>{membre ? `${membre.nbAnnonces} annonce${membre.nbAnnonces > 1 ? 's' : ''}` : ' '}</Text>
        </View>
      </View>
      {pub && pub.nbAvis > 0 && pub.note != null ? (
        <View style={[styles.meta, { marginTop: space.md }]}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Ionicons key={i} name={pub.note! >= i - 0.25 ? 'star' : pub.note! >= i - 0.75 ? 'star-half' : 'star-outline'} size={16} color="#F5B301" />
          ))}
          <Text style={[type.small, { marginLeft: 4, fontWeight: '700', color: colors.text }]}>{pub.note.toFixed(1).replace('.', ',')}</Text>
          <Text style={type.small}> · {pub.nbAvis} avis</Text>
        </View>
      ) : null}
      {membre?.depuis ? (
        <View style={[styles.meta, { marginTop: space.sm }]}>
          <Ionicons name="person-outline" size={15} color={colors.textMuted} />
          <Text style={type.small}>Membre depuis {moisAnnee(membre.depuis)}</Text>
        </View>
      ) : null}
      {pub && (pub.reactif || pub.confiance || pub.parrain) ? (
        <View style={styles.badges}>
          {pub.confiance ? <Badge icone="shield-checkmark" texte="Membre de confiance" /> : null}
          {pub.reactif ? <Badge icone="flash" texte="Réactif" /> : null}
          {pub.parrain ? <Badge icone="people" texte="Ambassadeur" /> : null}
        </View>
      ) : null}
      {avis.length ? (
        <View style={{ marginTop: space.lg, gap: space.sm }}>
          <Text style={[type.small, { fontWeight: '800', color: colors.text }]}>Derniers avis</Text>
          {avis.slice(0, 3).map((a) => (
            <View key={a.id} style={styles.avis}>
              <Text style={[type.small, { fontWeight: '700', color: colors.text }]}>{'★'.repeat(a.note)}{'☆'.repeat(5 - a.note)}  {a.auteur}</Text>
              {a.commentaire ? <Text style={[type.small, { marginTop: 2 }]} numberOfLines={3}>{a.commentaire}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
      {large ? <View style={{ marginTop: space.lg }}>{actions}</View> : null}
    </View>
  );

  const bas = (
    <>
      <RangeeAnnonces titre={`Les autres annonces de ${annonce.auteur}`} annonces={autres} />
      <RangeeAnnonces titre="Ces annonces peuvent vous intéresser" annonces={similaires} />
      {!estAMoi ? (
        <View style={styles.liensSecu}>
          <Pressable onPress={() => profil ? router.push({ pathname: '/signaler', params: { annonce: annonce.id, membre: annonce.user_id } }) : router.push('/connexion')} style={styles.lienSecu} accessibilityRole="button">
            <Ionicons name="flag-outline" size={16} color={colors.textSoft} />
            <Text style={styles.lienTexte}>Signaler cette annonce</Text>
          </Pressable>
          <Pressable onPress={bloquerAuteur} style={styles.lienSecu} accessibilityRole="button">
            <Ionicons name="ban-outline" size={16} color={colors.textSoft} />
            <Text style={styles.lienTexte}>Bloquer le membre</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/securite')} style={styles.lienSecu} accessibilityRole="button">
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.textSoft} />
            <Text style={styles.lienTexte}>Conseils de sécurité</Text>
          </Pressable>
        </View>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1 }}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.contenu, large && styles.contenuLarge]} showsVerticalScrollIndicator={false}>
          {large ? (
            <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }}>
              <View style={{ flex: 3 }}>{colonneGauche}</View>
              <View style={{ flex: 2, position: 'sticky' as 'relative', top: space.lg }}>{carteMembre}</View>
            </View>
          ) : (<>{colonneGauche}{carteMembre}</>)}
          {bas}
        </ScrollView>
        {/* barre d'action toujours visible en bas (téléphone) */}
        {!large ? <View style={styles.barreBas}>{actions}</View> : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: space.lg, paddingTop: 56, paddingBottom: 140 },
  contenuLarge: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingTop: space.xl, paddingBottom: space.xxl },
  photosCadre: { height: 320, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#E1E4E8', marginBottom: space.md },
  vide: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  boutonsPhoto: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 8 },
  rondPhoto: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  compteur: { position: 'absolute', bottom: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(20,24,33,0.65)', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  compteurTexte: { color: colors.white, fontSize: 12, fontWeight: '700' },
  bloc: {
    backgroundColor: '#FFFFFF', borderRadius: radius.lg, padding: space.lg, marginBottom: space.md,
    borderWidth: 1, borderColor: 'rgba(92,102,122,0.12)',
    shadowColor: colors.glassShadow, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  sousTitre: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: space.md },
  contrepartie: { marginTop: space.sm, fontSize: 21, fontWeight: '800', color: colors.mintDark },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.sm },
  recherche: { marginTop: space.lg, padding: space.md, borderRadius: radius.md, backgroundColor: colors.mintSoft, gap: 4 },
  info: { flexDirection: 'row', paddingVertical: 9, borderTopWidth: 1, borderTopColor: 'rgba(92,102,122,0.1)' },
  infoCle: { flex: 1, fontSize: 14, color: colors.textMuted },
  infoValeur: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  remise: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  auteur: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarTexte: { color: colors.white, fontSize: 21, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  btnEchange: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 54, borderRadius: radius.pill,
    backgroundColor: colors.mintSoft, borderWidth: 1.5, borderColor: colors.mint,
  },
  btnEchangeTexte: { fontSize: 14, fontWeight: '800', color: colors.mintDark },
  barreBas: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl,
    backgroundColor: 'rgba(246,249,255,0.94)', borderTopWidth: 1, borderTopColor: colors.glassEdgeDark,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: space.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.mintSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeTexte: { fontSize: 12, fontWeight: '800', color: colors.mintDark },
  avis: { backgroundColor: '#F5F7FA', borderRadius: radius.sm, padding: space.sm },
  liensSecu: { marginTop: space.xl, gap: 2 },
  lienSecu: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  lienTexte: { fontSize: 14, color: colors.textSoft, fontWeight: '600', textDecorationLine: 'underline' },
});
