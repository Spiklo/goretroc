import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { Case, Erreur } from '@/components/Formulaire';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { CHANGEMENTS } from '@/data/legal';
import { alerte } from '@/lib/alerte';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { useSuppressionCompte } from '@/state/suppressionCompte';
import { colors, space, type } from '@/theme';

const TEXTES = [
  { label: 'Lire les conditions générales', href: '/cgu' },
  { label: 'Lire la politique de confidentialité', href: '/confidentialite' },
] as const;

/** Affiché à un membre dont le dernier accord porte sur une ancienne version des conditions. */
export default function NouvelAccord() {
  const { accepterConditions, deconnecter } = useSession();
  const { suppression, demanderSuppression } = useSuppressionCompte();
  const [coche, setCoche] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  async function accepter() {
    setErreur('');
    if (!coche) return setErreur('Coche la case pour accepter les conditions.');
    setEnvoi(true);
    try {
      await accepterConditions(); // l'accueil s'affiche tout seul ensuite (voir _layout.tsx)
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Ecran>
      <EnTete surtitre="MISE À JOUR" titre="Nos conditions ont changé" />
      <GlassCard strong>
        <Text style={[type.body, { marginBottom: space.md }]}>
          Pour continuer à utiliser GORETROC avec ton compte, lis et accepte la nouvelle version. Voici ce qui change :
        </Text>
        {CHANGEMENTS.map((c) => (
          <View key={c} style={styles.point}>
            <Ionicons name="ellipse" size={7} color={colors.mintDark} style={{ marginTop: 7 }} />
            <Text style={[type.body, { flex: 1 }]}>{c}</Text>
          </View>
        ))}
        <View style={{ marginVertical: space.md }}>
          {TEXTES.map((t, i) => (
            <Pressable key={t.href} onPress={() => router.push(t.href)} accessibilityRole="link"
              style={[styles.ligne, i > 0 && styles.separateur]}>
              <Ionicons name="document-text-outline" size={20} color={colors.accent} />
              <Text style={[type.headline, { flex: 1, fontSize: 15 }]}>{t.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
        <Case coche={coche} onPress={() => { setCoche((v) => !v); setErreur(''); }}>
          <Text style={type.body}>J’accepte les conditions générales et la politique de confidentialité.</Text>
        </Case>
        <Erreur texte={erreur} />
        <View style={{ marginTop: space.md }}>
          {envoi ? <ActivityIndicator color={colors.accent} /> : <GradientButton label="Accepter et continuer" onPress={accepter} />}
        </View>
      </GlassCard>
      <View style={{ gap: space.md, marginTop: space.xl }}>
        <GlassButton label="Se déconnecter" onPress={() => deconnecter().catch((e) => alerte('Erreur', messageErreur(e)))} />
        {suppression ? (
          <ActivityIndicator color={colors.danger} />
        ) : (
          <Pressable onPress={demanderSuppression} accessibilityRole="button" style={styles.supprimer}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text style={styles.supprimerTexte}>Supprimer mon compte</Text>
          </Pressable>
        )}
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: space.sm, marginBottom: space.sm },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  separateur: { borderTopWidth: 1, borderTopColor: 'rgba(16,35,29,0.07)' },
  supprimer: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  supprimerTexte: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
