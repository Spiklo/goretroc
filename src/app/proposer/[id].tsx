import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { Annonce, ICONE_CATEGORIE, labelType, lireAnnonce, mesAnnonces } from '@/data/annonces';
import { envoyerMessage, ouvrirConversation } from '@/data/messagerie';
import { alerte } from '@/lib/alerte';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

/** « Proposer un échange » : je choisis un de mes objets à offrir contre l'annonce. */
export default function ProposerEchange() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useSession();
  const [cible, setCible] = useState<Annonce | null>(null);
  const [miennes, setMiennes] = useState<Annonce[]>([]);
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState<string | null>(null);

  useEffect(() => {
    if (!profil) { router.replace('/connexion'); return; }
    if (!id) return;
    Promise.all([lireAnnonce(id), mesAnnonces(profil.id)])
      .then(([a, m]) => { setCible(a); setMiennes(m.filter((x) => x.statut === 'active' && x.type !== 'Recherche')); })
      .catch((e) => alerte('Erreur', messageErreur(e)))
      .finally(() => setChargement(false));
  }, [id, profil]);

  async function proposer(objet: Annonce) {
    if (!profil || !cible) return;
    setEnvoi(objet.id);
    try {
      const conv = await ouvrirConversation(cible.id, profil.id, cible.user_id);
      await envoyerMessage(conv, profil.id,
        `Proposition d'échange : je te propose « ${objet.titre} » (${objet.ville}) contre ton annonce « ${cible.titre} ». Ça t'intéresse ?`);
      router.replace({ pathname: '/conversation/[id]', params: { id: conv } });
    } catch (e) { alerte('Envoi impossible', messageErreur(e)); }
    finally { setEnvoi(null); }
  }

  if (chargement) return <Ecran><ActivityIndicator style={{ marginTop: 140 }} color={colors.marqueFonce} /></Ecran>;

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="PROPOSER UN ÉCHANGE" titre={cible ? `Contre « ${cible.titre} »` : 'Annonce introuvable'} />
      {miennes.length === 0 ? (
        <GlassCard>
          <Text style={[type.headline, { textAlign: 'center' }]}>Tu n’as pas encore d’objet à proposer</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: space.sm, marginBottom: space.lg }]}>Dépose une annonce en une minute, puis reviens proposer ton échange.</Text>
          <GradientButton label="Déposer une annonce" onPress={() => router.replace('/deposer')} />
        </GlassCard>
      ) : (
        <>
          <Text style={[type.body, { marginBottom: space.lg }]}>Choisis l’objet que tu offres. Un message part tout de suite au propriétaire.</Text>
          {miennes.map((m) => (
            <Pressable key={m.id} onPress={() => proposer(m)} disabled={!!envoi} accessibilityRole="button" accessibilityLabel={`Proposer ${m.titre}`}
              style={({ pressed }) => [styles.ligne, pressed && { opacity: 0.8 }]}>
              {m.photos[0] ? <Image source={{ uri: m.photos[0] }} style={styles.vignette} /> : (
                <View style={[styles.vignette, styles.vide]}><Ionicons name={ICONE_CATEGORIE[m.categorie] ?? 'cube-outline'} size={26} color={colors.accentDark} /></View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={type.headline} numberOfLines={1}>{m.titre}</Text>
                <Text style={type.small}>{labelType(m.type)} · {m.ville}</Text>
              </View>
              {envoi === m.id ? <ActivityIndicator color={colors.marqueFonce} /> : <Ionicons name="swap-horizontal" size={22} color={colors.marqueFonce} />}
            </Pressable>
          ))}
        </>
      )}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.md,
    backgroundColor: colors.carte, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.bord,
  },
  vignette: { width: 60, height: 60, borderRadius: radius.sm, backgroundColor: colors.vignette },
  vide: { alignItems: 'center', justifyContent: 'center' },
});
