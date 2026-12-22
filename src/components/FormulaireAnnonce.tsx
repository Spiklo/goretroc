import { useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassCard, GradientButton } from './Glass';
import { Champ, Erreur, Segment } from './Formulaire';
import { CATEGORIES, Categorie, Etat, ETATS, NouvelleAnnonce, PhotoChoisie, preparerPhoto, TYPES, TypeAnnonce } from '@/data/annonces';
import { messageErreur } from '@/lib/supabase';
import { colors, radius, space, type } from '@/theme';

const MAX_PHOTOS = 3;

export type ValeursAnnonce = Omit<NouvelleAnnonce, 'photos'>;
export type ResultatFormulaire = ValeursAnnonce & { nouvelles: PhotoChoisie[]; gardees: string[]; retirees: string[] };

export function FormulaireAnnonce({
  initial, photosExistantes = [], libelle, onValider,
}: {
  initial: ValeursAnnonce;
  photosExistantes?: string[];
  libelle: string;
  onValider: (r: ResultatFormulaire) => Promise<void>;
}) {
  const [gardees, setGardees] = useState<string[]>(photosExistantes);
  const [nouvelles, setNouvelles] = useState<PhotoChoisie[]>([]);
  const [v, setV] = useState<ValeursAnnonce>(initial);
  const [envoi, setEnvoi] = useState(false);
  const [preparation, setPreparation] = useState(false);
  const [erreur, setErreur] = useState('');
  const maj = <K extends keyof ValeursAnnonce>(k: K, x: ValeursAnnonce[K]) => setV((o) => ({ ...o, [k]: x }));
  const total = gardees.length + nouvelles.length;

  async function ajouterPhotos() {
    const restantes = MAX_PHOTOS - total;
    if (restantes <= 0) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: restantes, quality: 1,
    });
    if (res.canceled) return;
    setPreparation(true);
    try {
      const prets: PhotoChoisie[] = [];
      for (const a of res.assets.slice(0, restantes)) prets.push(await preparerPhoto(a.uri, a.width));
      setNouvelles((p) => [...p, ...prets].slice(0, MAX_PHOTOS - gardees.length));
    } catch (e) {
      alerte('Photo', 'Impossible de préparer cette photo : ' + messageErreur(e));
    } finally {
      setPreparation(false);
    }
  }

  async function valider() {
    setErreur('');
    if (v.titre.trim().length < 3) return setErreur('Le titre doit faire au moins 3 caractères.');
    if (v.description.trim().length < 10) return setErreur('Décris ton annonce en au moins 10 caractères.');
    if (v.ville.trim().length < 2) return setErreur('Indique ta ville.');
    if (v.codePostal.trim() && !/^[0-9]{5}$/.test(v.codePostal.trim())) return setErreur('Le code postal doit contenir 5 chiffres.');
    setEnvoi(true);
    try {
      await onValider({ ...v, nouvelles, gardees, retirees: photosExistantes.filter((u) => !gardees.includes(u)) });
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <GlassCard strong>
      <Text style={styles.label}>Photos ({total}/{MAX_PHOTOS})</Text>
      <View style={styles.photos}>
        {gardees.map((u) => (
          <View key={u}>
            <Image source={{ uri: u }} style={styles.vignette} />
            <Pressable style={styles.retirer} onPress={() => setGardees((x) => x.filter((y) => y !== u))} accessibilityLabel="Retirer la photo" hitSlop={8}>
              <Ionicons name="close" size={14} color={colors.white} />
            </Pressable>
          </View>
        ))}
        {nouvelles.map((p, i) => (
          <View key={p.uri}>
            <Image source={{ uri: p.uri }} style={styles.vignette} />
            <Pressable style={styles.retirer} onPress={() => setNouvelles((x) => x.filter((_, j) => j !== i))} accessibilityLabel="Retirer la photo" hitSlop={8}>
              <Ionicons name="close" size={14} color={colors.white} />
            </Pressable>
          </View>
        ))}
        {total < MAX_PHOTOS ? (
          <Pressable style={[styles.vignette, styles.ajout]} onPress={ajouterPhotos} accessibilityLabel="Ajouter des photos" disabled={preparation}>
            {preparation ? <ActivityIndicator color={colors.accent} /> : <Ionicons name="camera-outline" size={26} color={colors.textSoft} />}
            <Text style={type.small}>Ajouter</Text>
          </Pressable>
        ) : null}
      </View>

      <Champ label="Titre" value={v.titre} onChangeText={(t) => maj('titre', t)} placeholder="Ex. : Vélo de ville, cours de guitare…" maxLength={80} />

      <Text style={styles.label}>Type d’annonce</Text>
      <Segment<TypeAnnonce> options={TYPES.map((t) => ({ cle: t.cle, label: t.label }))} valeur={v.type} onChange={(t) => maj('type', t)} />

      <Text style={styles.label}>Catégorie</Text>
      <View style={styles.categories}>
        {CATEGORIES.map((c) => (
          <Pressable key={c} onPress={() => maj('categorie', c as Categorie)} style={[styles.cat, v.categorie === c && styles.catActive]}
            accessibilityState={{ selected: v.categorie === c }}>
            <Text style={[styles.catTexte, v.categorie === c && { color: colors.text, fontWeight: '700' }]}>{c}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Description</Text>
      <TextInput value={v.description} onChangeText={(t) => maj('description', t)} multiline maxLength={2000}
        placeholder="État, taille, disponibilité…" placeholderTextColor={colors.textMuted} style={styles.zone} accessibilityLabel="Description" />

      {v.type === 'Echange' || v.type === 'Don' ? (
        <>
          <Text style={styles.label}>État de l’objet (facultatif)</Text>
          <View style={styles.categories}>
            {ETATS.map((e) => (
              <Pressable key={e} onPress={() => maj('etat', v.etat === e ? null : (e as Etat))} style={[styles.cat, v.etat === e && styles.catActive]}
                accessibilityState={{ selected: v.etat === e }}>
                <Text style={[styles.catTexte, v.etat === e && { color: colors.text, fontWeight: '700' }]}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {v.type === 'Echange' ? (
        <Champ label="En échange, je cherche (facultatif)" value={v.recherche} onChangeText={(t) => maj('recherche', t)}
          placeholder="Ex. : une étagère, un coup de main…" maxLength={300} />
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 2 }}><Champ label="Ville" value={v.ville} onChangeText={(t) => maj('ville', t)} placeholder="Aubervilliers" maxLength={80} /></View>
        <View style={{ flex: 1 }}><Champ label="Code postal" value={v.codePostal} onChangeText={(t) => maj('codePostal', t)} placeholder="93300" keyboardType="number-pad" maxLength={5} /></View>
      </View>

      <Erreur texte={erreur} />
      <View style={{ marginTop: space.sm }}>
        {envoi ? <ActivityIndicator color={colors.accent} /> : <GradientButton label={libelle} onPress={valider} />}
      </View>
      <Text style={[type.small, { textAlign: 'center', marginTop: space.md }]}>
        En publiant, tu confirmes respecter les conditions générales (objets légaux, pas de contenu choquant).
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.textSoft, marginBottom: 6, marginLeft: 4 },
  photos: { flexDirection: 'row', gap: space.sm, marginBottom: space.lg },
  vignette: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: '#E1E4E8' },
  ajout: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textMuted, backgroundColor: colors.glass },
  retirer: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  cat: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: 'rgba(30,34,40,0.06)', borderWidth: 1.5, borderColor: 'transparent' },
  catActive: { backgroundColor: '#FFFFFF', borderColor: colors.glassBorder, borderBottomColor: colors.glassEdgeDark, shadowColor: colors.glassShadow, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  catTexte: { fontSize: 13, fontWeight: '600', color: colors.textSoft },
  zone: {
    minHeight: 110, textAlignVertical: 'top', padding: space.lg, fontSize: 16, color: colors.text, marginBottom: space.md,
    backgroundColor: colors.glassStrong, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.glassBorder, borderBottomColor: colors.glassEdgeDark,
  },
});
