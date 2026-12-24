import { useCallback, useEffect, useRef, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Image, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LARGEUR_SITE, useEcranLarge } from '@/lib/ecranLarge';
import { ouvrirDon } from '@/lib/dons';
import { AuroraBackground, GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { GrilleAnnonces, RangeeAnnonces } from '@/components/AnnonceCard';
import { Tendances } from '@/components/Tendances';
import { annoncesParIds } from '@/data/annonces';
import { creerAlerte, listerAlertes, nouveautes } from '@/data/alertes';
import { filtresAlerte } from '@/lib/ouvertureAlerte';
import { lireVus } from '@/lib/vus';
import { useSession } from '@/state/session';
import { Annonce, CATEGORIES, Categorie, distanceKm, maPosition, PAR_PAGE, rechercherAnnonces, TYPES, TypeAnnonce } from '@/data/annonces';
import { messageErreur, supabase } from '@/lib/supabase';
import { useBlocages } from '@/state/blocages';
import { ActionDecouvrir, Decouvrir } from '@/components/Decouvrir';
import { colors, radius, space, type } from '@/theme';

const RAYONS = [5, 10, 25, 50];

export default function Accueil() {
  const { bloques } = useBlocages();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [page, setPage] = useState(0);
  const [fin, setFin] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [suite, setSuite] = useState(false);
  const [rafraichit, setRafraichit] = useState(false);
  const [erreur, setErreur] = useState('');
  const [typeF, setTypeF] = useState<TypeAnnonce | null>(null);
  const [categorie, setCategorie] = useState<Categorie | null>(null);
  const [saisie, setSaisie] = useState('');
  const [recherche, setRecherche] = useState('');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [rayon, setRayon] = useState<number | null>(null);
  // centre de l'alerte ouverte : gardé à part de la vraie position, que « Autour de moi » continue d'utiliser
  const [centreAlerte, setCentreAlerte] = useState<{ lat: number; lng: number } | null>(null);
  const centre = centreAlerte ?? position;
  const [localise, setLocalise] = useState(false);
  const demande = useRef(0);
  const large = useEcranLarge();
  // la barre du haut du site envoie la recherche et la catégorie dans l'adresse
  const params = useLocalSearchParams<{ q?: string; categorie?: string; type?: string; alerte?: string; ouverture?: string }>();
  // une alerte à ouvrir : on attend son rayon avant de chercher, pour ne pas afficher toute la France
  const idAlerte = typeof params.alerte === 'string' ? params.alerte : '';
  const cleAlerte = idAlerte ? `${idAlerte}-${params.ouverture ?? ''}` : '';
  const [alerteAppliquee, setAlerteAppliquee] = useState('');
  const attendAlerte = cleAlerte !== '' && cleAlerte !== alerteAppliquee;
  const { profil, estAdmin } = useSession();
  const [nbSignalements, setNbSignalements] = useState(0);
  const [vus, setVus] = useState<Annonce[]>([]);
  const [nbNouveautes, setNbNouveautes] = useState(0);
  const [creationAlerte, setCreationAlerte] = useState(false);
  useEffect(() => {
    if (typeof params.type === 'string') setTypeF(TYPES.some((t) => t.cle === params.type) ? (params.type as TypeAnnonce) : null);
  }, [params.type]);
  useEffect(() => { if (typeof params.q === 'string') { setSaisie(params.q); setRecherche(params.q); } }, [params.q]);
  useEffect(() => {
    if (typeof params.categorie === 'string') setCategorie(CATEGORIES.includes(params.categorie as Categorie) ? (params.categorie as Categorie) : null);
  }, [params.categorie]);
  useEffect(() => {
    if (!attendAlerte) return;
    let annule = false;
    demande.current++; // une recherche lancée avant l'ouverture ne doit plus s'afficher
    setChargement(true);
    listerAlertes().then((liste) => {
      if (annule) return;
      const trouvee = liste.find((x) => x.id === idAlerte);
      if (!trouvee) throw new Error('Cette alerte n’existe plus.');
      const f = filtresAlerte(trouvee);
      setSaisie(f.q ?? ''); setRecherche(f.q ?? '');
      setCategorie(f.categorie); setTypeF(f.type);
      setCentreAlerte(f.position); setRayon(f.rayonKm);
    }).catch((e) => {
      if (annule) return;
      setCentreAlerte(null); setRayon(null);
      alerte('Alerte', `Impossible de retrouver la zone de cette alerte : les résultats viennent de partout. ${messageErreur(e)}`);
    }).finally(() => { if (!annule) setAlerteAppliquee(cleAlerte); });
    return () => { annule = true; };
  }, [attendAlerte, cleAlerte, idAlerte]);

  // la recherche part 0,4 s après la dernière lettre tapée
  useEffect(() => { const t = setTimeout(() => setRecherche(saisie), 400); return () => clearTimeout(t); }, [saisie]);

  const charger = useCallback(async (p: number) => {
    if (attendAlerte) return;
    const n = ++demande.current;
    if (p > 0) setSuite(true);
    try {
      setErreur('');
      const res = await rechercherAnnonces({ q: recherche, type: typeF, categorie, position: centre, rayonKm: rayon }, p);
      if (n !== demande.current) return; // une recherche plus récente est en cours
      setAnnonces((prev) => (p === 0 ? res : [...prev, ...res]));
      setPage(p);
      setFin(res.length < PAR_PAGE);
    } catch (e) {
      if (n === demande.current) setErreur(messageErreur(e));
    } finally {
      if (n === demande.current) { setChargement(false); setRafraichit(false); setSuite(false); }
    }
  }, [recherche, typeF, categorie, centre, rayon, attendAlerte]);

  useEffect(() => { charger(0); }, [charger]);
  // retour sur l'onglet (ex. après une publication) : on rafraîchit
  const premier = useRef(true);
  useFocusEffect(useCallback(() => { if (premier.current) { premier.current = false; return; } charger(0); }, [charger]));

  // « Vus récemment » (gardés sur l'appareil) et nouveautés des alertes, à chaque retour sur l'accueil
  useFocusEffect(useCallback(() => {
    lireVus().then(async (ids) => {
      const liste = await annoncesParIds(ids.slice(0, 12));
      setVus(ids.map((i) => liste.find((a) => a.id === i)).filter((a): a is Annonce => !!a));
    }).catch(() => {});
    if (estAdmin) {
      supabase.rpc('gt_admin_signalements').then(({ data }) => setNbSignalements(Array.isArray(data) ? data.length : 0));
    } else setNbSignalements(0);
    if (!profil) { setNbNouveautes(0); return; }
    listerAlertes().then(async (al) => {
      const nb = await Promise.all(al.map((a) => nouveautes(a, profil.id).then((r) => r.length).catch(() => 0)));
      setNbNouveautes(nb.reduce((x, y) => x + y, 0));
    }).catch(() => {});
  }, [profil, estAdmin]));

  async function nouvelleAlerte() {
    if (!profil) { router.push('/connexion'); return; }
    setCreationAlerte(true);
    try {
      const label = await creerAlerte({ q: recherche, categorie, type: typeF, position: centre, rayonKm: rayon });
      alerte('Alerte créée', `Tu verras les nouvelles annonces « ${label} » dans Mes alertes.`);
    } catch (e) { alerte('Alerte impossible', messageErreur(e)); }
    finally { setCreationAlerte(false); }
  }

  async function autourDeMoi(km: number | null) {
    if (km == null) { setCentreAlerte(null); setRayon(null); return; }
    if (!position) {
      setLocalise(true);
      try {
        const p = await maPosition();
        if (!p) { alerte('Position', Platform.OS === 'web' ? 'Safari doit pouvoir utiliser ta position : touche « Autoriser » quand il le demande. Si tu as refusé, va dans Réglages › Safari › Position et choisis « Demander ».' : 'Autorise la localisation dans Réglages pour chercher autour de toi.'); return; }
        setPosition(p);
      } catch { alerte('Position', 'Impossible de trouver ta position pour le moment.'); return; }
      finally { setLocalise(false); }
    }
    setCentreAlerte(null);
    setRayon(km);
  }

  function decouvrir(a: ActionDecouvrir) {
    if (a === 'autour') autourDeMoi(10);
    else if (a === 'dons') { setTypeF('Don'); setCategorie(null); }
    else if (a === 'express') router.push('/express');
    else if (a === 'redaction') router.push('/aide-redaction');
    else if (a === 'securite') router.push('/securite');
  }

  const visibles = annonces.filter((a) => !bloques.includes(a.user_id));
  const distanceDe = centre ? (a: Annonce) => (a.lat != null && a.lng != null ? distanceKm(centre, { lat: a.lat, lng: a.lng }) : null) : undefined;

  const puce = (actif: boolean, label: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityState={{ selected: actif }}>
      {actif ? (
        <View style={[styles.chip, styles.chipActif]}>
          <Text style={[styles.chipTexte, { color: colors.mintDark, fontWeight: '800' }]}>{label}</Text>
        </View>
      ) : (
        <View style={[styles.chip, styles.chipVerre]}><Text style={styles.chipTexte}>{label}</Text></View>
      )}
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, large && styles.contentLarge]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={rafraichit} onRefresh={() => { setRafraichit(true); charger(0); }} />}
        >
          {!large ? (
            <View style={styles.marque}>
              <Image source={require('../../../assets/icon.png')} style={styles.logo} />
              <Text style={styles.nom}>GORETROC</Text>
            </View>
          ) : null}

          <GlassCard strong style={{ marginBottom: space.xl }}>
            <View style={large ? styles.heroLarge : undefined}>
              <View style={large ? { flex: 1 } : undefined}>
                <Text style={type.caption}>LE LOCAL A DU BON</Text>
                <Text style={[type.display, { marginTop: 6 }]}>Les bonnes choses{large ? ' ' : '\n'}circulent ici.</Text>
                <Text style={[type.body, { marginTop: space.sm, marginBottom: large ? 0 : space.lg }]}>
                  Donnez, échangez et partagez des services, tout près de chez vous.
                </Text>
              </View>
              {!large ? <GradientButton label="Déposer une annonce" onPress={() => router.push('/deposer')} /> : null}
            </View>
          </GlassCard>

          {nbSignalements > 0 ? (
            <Pressable onPress={() => router.push('/moderation')} style={[styles.bandeau, { backgroundColor: colors.danger }]} accessibilityRole="button">
              <Ionicons name="flag" size={20} color={colors.onAction} />
              <Text style={styles.bandeauTexte}>{nbSignalements} signalement{nbSignalements > 1 ? 's' : ''} à examiner</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.onAction} />
            </Pressable>
          ) : null}

          {nbNouveautes > 0 ? (
            <Pressable onPress={() => router.push('/alertes')} style={styles.bandeau} accessibilityRole="button">
              <Ionicons name="notifications" size={20} color={colors.onAction} />
              <Text style={styles.bandeauTexte}>{nbNouveautes >= 30 ? '30+' : nbNouveautes} nouvelle{nbNouveautes > 1 ? 's' : ''} annonce{nbNouveautes > 1 ? 's' : ''} pour tes alertes</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.onAction} />
            </Pressable>
          ) : null}

          <Decouvrir onAction={decouvrir} />

          {!large ? <View style={styles.recherche}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput value={saisie} onChangeText={setSaisie} placeholder="Un vélo, un coup de main, une ville…"
              placeholderTextColor={colors.textMuted} style={styles.input} returnKeyType="search" clearButtonMode="while-editing"
              accessibilityLabel="Rechercher une annonce" />
          </View> : null}

          <View style={styles.filtres}>
            {puce(typeF === null, 'Tout voir', () => setTypeF(null))}
            {TYPES.map((t) => puce(typeF === t.cle, t.label, () => setTypeF(t.cle)))}
          </View>
          {!large ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.defilant} contentContainerStyle={styles.defilantContenu}>
            {puce(categorie === null, 'Toutes catégories', () => setCategorie(null))}
            {CATEGORIES.map((c) => puce(categorie === c, c, () => setCategorie(c)))}
          </ScrollView> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.defilant, { marginBottom: space.xl }]} contentContainerStyle={styles.defilantContenu}>
            <View style={styles.autour}>
              {localise ? <ActivityIndicator size="small" color={colors.accent} /> : <Ionicons name="navigate-outline" size={15} color={colors.textSoft} />}
              <Text style={styles.autourTexte}>Autour de moi</Text>
            </View>
            {puce(rayon === null, 'Partout', () => autourDeMoi(null))}
            {RAYONS.map((k) => puce(rayon === k, `${k} km`, () => autourDeMoi(k)))}
          </ScrollView>

          {!recherche && !categorie && !typeF && !rayon ? <View style={{ marginTop: -space.md, marginBottom: space.xl }}><RangeeAnnonces titre="Vus récemment" annonces={vus} /></View> : null}

          {!recherche && !categorie && !typeF && !rayon && !chargement ? <Tendances annonces={annonces} onChoisir={(c) => setCategorie(c)} /> : null}

          {recherche || categorie || typeF || rayon ? (
            <Pressable onPress={nouvelleAlerte} disabled={creationAlerte} style={styles.boutonAlerte} accessibilityRole="button">
              {creationAlerte ? <ActivityIndicator size="small" color={colors.mintDark} /> : <Ionicons name="notifications-outline" size={18} color={colors.mintDark} />}
              <Text style={styles.boutonAlerteTexte}>Créer une alerte pour cette recherche</Text>
            </Pressable>
          ) : null}

          <Text style={type.caption}>{rayon ? `À MOINS DE ${rayon} KM${centreAlerte ? ' DU LIEU DE L’ALERTE' : ''}` : 'À DEUX PAS DE VOUS'}</Text>
          <Text style={[type.title, { marginBottom: space.md }]}>{categorie ? categorie : recherche ? `Résultats pour « ${recherche} »` : 'À découvrir'}</Text>

          {chargement || attendAlerte ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: space.xl }} />
          ) : erreur ? (
            <GlassCard>
              <Text style={[type.headline, { textAlign: 'center' }]}>Impossible de charger les annonces</Text>
              <Text style={[type.body, { textAlign: 'center', marginTop: 4 }]}>{erreur}</Text>
            </GlassCard>
          ) : visibles.length === 0 ? (
            <GlassCard>
              <Text style={[type.headline, { textAlign: 'center' }]}>Aucune annonce trouvée</Text>
              <Text style={[type.body, { textAlign: 'center', marginTop: 4 }]}>
                {recherche || typeF || categorie || rayon ? 'Essaie un autre mot, un autre filtre ou un rayon plus grand.' : 'Sois la première personne à publier une annonce.'}
              </Text>
            </GlassCard>
          ) : (
            <>
              <GrilleAnnonces annonces={visibles} distanceDe={distanceDe} />
              {!fin ? (
                <View style={{ marginTop: space.sm }}>
                  {suite ? <ActivityIndicator color={colors.accent} /> : <GlassButton label="Voir plus d’annonces" onPress={() => charger(page + 1)} />}
                </View>
              ) : null}
            </>
          )}

          {large ? (
            <View style={styles.pied}>
              <Text style={styles.piedMarque}>GORETROC · le troc et le don entre voisins</Text>
              <View style={styles.piedLiens}>
                <Pressable onPress={() => router.push('/mission')}><Text style={styles.piedLien}>Notre mission</Text></Pressable>
                <Pressable onPress={() => router.push('/cgu')}><Text style={styles.piedLien}>Conditions générales</Text></Pressable>
                <Pressable onPress={() => router.push('/confidentialite')}><Text style={styles.piedLien}>Confidentialité</Text></Pressable>
                <Pressable onPress={() => router.push('/securite')}><Text style={styles.piedLien}>Conseils de sécurité</Text></Pressable>
                <Pressable onPress={() => ouvrirDon()}><Text style={styles.piedLien}>Soutenir GORETROC</Text></Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, paddingBottom: 140 },
  contentLarge: { width: '100%', maxWidth: LARGEUR_SITE, alignSelf: 'center', paddingTop: space.xl, paddingBottom: space.xl },
  bandeau: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.mint, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: 14, marginBottom: space.xl },
  bandeauTexte: { flex: 1, color: colors.onAction, fontSize: 15, fontWeight: '800' },
  boutonAlerte: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start', backgroundColor: colors.mintSoft, borderWidth: 1.5, borderColor: colors.mint, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: 10, marginBottom: space.xl },
  boutonAlerteTexte: { fontSize: 14, fontWeight: '800', color: colors.mintDark },
  heroLarge: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  pied: { marginTop: space.xxl, paddingTop: space.xl, borderTopWidth: 1, borderTopColor: colors.glassEdgeDark, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.md },
  piedMarque: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  piedLiens: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl },
  piedLien: { fontSize: 13, color: colors.textSoft, textDecorationLine: 'underline' },
  marque: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  logo: { width: 40, height: 40, borderRadius: 11 },
  nom: { marginLeft: space.sm, fontSize: 20, fontWeight: '800', letterSpacing: 1.5, color: colors.text, flex: 1 },
  recherche: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm,
    backgroundColor: colors.glassStrong, borderColor: colors.glassBorder, borderWidth: 1.5, borderBottomColor: colors.glassEdgeDark,
    borderRadius: radius.pill, paddingHorizontal: space.lg, height: 50, marginBottom: space.md,
  },
  input: { flex: 1, fontSize: 15, color: colors.text },
  filtres: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm },
  defilant: { marginHorizontal: -space.xl, marginBottom: space.sm },
  defilantContenu: { gap: space.sm, paddingHorizontal: space.xl, alignItems: 'center' },
  autour: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 4 },
  autourTexte: { fontSize: 13, fontWeight: '700', color: colors.textSoft },
  don: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: space.xl, paddingVertical: 12 },
  donTexte: { fontSize: 14, fontWeight: '700', color: colors.textSoft, textDecorationLine: 'underline' },
  chip: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  chipActif: { backgroundColor: colors.mintSoft, borderWidth: 1.5, borderColor: colors.mint, shadowColor: colors.glassShadow, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  chipVerre: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  chipTexte: { fontSize: 13, fontWeight: '600', color: colors.textSoft },
});
