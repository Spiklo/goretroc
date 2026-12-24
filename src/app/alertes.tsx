import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { Alerte, listerAlertes, marquerVue, nouveautes, supprimerAlerte } from '@/data/alertes';
import { alerte } from '@/lib/alerte';
import { parametresOuverture } from '@/lib/ouvertureAlerte';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

/** Mes alertes : recherches enregistrées et nombre de nouvelles annonces depuis la dernière visite. */
export default function MesAlertes() {
  const { profil } = useSession();
  const [alertes, setAlertes] = useState<(Alerte & { nouvelles: number })[]>([]);
  const [chargement, setChargement] = useState(true);

  const charger = useCallback(async () => {
    if (!profil) { setChargement(false); return; }
    try {
      const liste = await listerAlertes();
      const avecNb = await Promise.all(liste.map(async (a) => ({ ...a, nouvelles: (await nouveautes(a, profil.id).catch(() => [])).length })));
      setAlertes(avecNb);
    } catch (e) { alerte('Erreur', messageErreur(e)); }
    finally { setChargement(false); }
  }, [profil]);
  useFocusEffect(useCallback(() => { charger(); }, [charger]));

  async function ouvrir(a: Alerte) {
    try { await marquerVue(a.id); } catch { /* sans gravité */ }
    router.navigate({ pathname: '/', params: parametresOuverture(a, Date.now()) });
  }

  function retirer(a: Alerte) {
    alerte('Supprimer l’alerte', `« ${a.label} » ne te préviendra plus.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => {
        try { await supprimerAlerte(a.id); setAlertes((l) => l.filter((x) => x.id !== a.id)); } catch (e) { alerte('Erreur', messageErreur(e)); }
      } },
    ]);
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="NE RATE RIEN" titre="Mes alertes" />
      {!profil ? (
        <GlassCard strong>
          <Text style={[type.body, { textAlign: 'center', marginBottom: space.lg }]}>Connecte-toi pour enregistrer tes recherches et voir les nouvelles annonces.</Text>
          <GradientButton label="Se connecter" onPress={() => router.push('/connexion')} />
        </GlassCard>
      ) : chargement ? <ActivityIndicator color={colors.marque} style={{ marginTop: space.xl }} /> : alertes.length === 0 ? (
        <GlassCard strong>
          <Ionicons name="notifications-outline" size={34} color={colors.marqueFonce} style={{ alignSelf: 'center', marginBottom: space.sm }} />
          <Text style={[type.headline, { textAlign: 'center' }]}>Aucune alerte pour l’instant</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: space.sm }]}>Fais une recherche sur l’accueil (un mot, une catégorie, un rayon), puis touche « Créer une alerte ».</Text>
        </GlassCard>
      ) : alertes.map((a) => (
        <View key={a.id} style={styles.ligne}>
          <Pressable onPress={() => ouvrir(a)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }} accessibilityRole="button">
            <View style={styles.rond}><Ionicons name="notifications" size={20} color={colors.marqueFonce} /></View>
            <View style={{ flex: 1 }}>
              <Text style={type.headline} numberOfLines={1}>{a.label}</Text>
              <Text style={[type.small, a.nouvelles > 0 && { color: colors.marqueFonce, fontWeight: '800' }]}>
                {a.nouvelles > 0 ? `${a.nouvelles >= 30 ? '30+' : a.nouvelles} nouvelle${a.nouvelles > 1 ? 's' : ''} annonce${a.nouvelles > 1 ? 's' : ''}` : 'Rien de nouveau'}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={() => retirer(a)} hitSlop={10} accessibilityLabel={`Supprimer l’alerte ${a.label}`}>
            <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      <Text style={[type.small, { textAlign: 'center', marginTop: space.lg }]}>Les notifications sur le téléphone arriveront avec la version App Store.</Text>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.md,
    backgroundColor: colors.carte, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.bord,
  },
  rond: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.marquePale, alignItems: 'center', justifyContent: 'center' },
});
