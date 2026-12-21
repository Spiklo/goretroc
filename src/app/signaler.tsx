import { useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { Erreur } from '@/components/Formulaire';
import { MOTIFS, signaler } from '@/data/messagerie';
import { messageErreur } from '@/lib/supabase';
import { useBlocages } from '@/state/blocages';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

export default function Signaler() {
  const { annonce, membre } = useLocalSearchParams<{ annonce?: string; membre?: string }>();
  const { profil } = useSession();
  const { bloquer } = useBlocages();
  const [motif, setMotif] = useState('');
  const [details, setDetails] = useState('');
  const [aussiBloquer, setAussiBloquer] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  async function envoyer() {
    if (!profil) { router.replace('/connexion'); return; }
    if (!motif) return setErreur('Choisis un motif.');
    setEnvoi(true); setErreur('');
    try {
      await signaler(profil.id, { adId: annonce ?? null, membreId: membre ?? null, motif, details });
      if (aussiBloquer && membre) await bloquer(membre);
      alerte('Merci', 'Ton signalement a été envoyé. Il sera examiné sous 24 heures.');
      router.back();
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Ecran>
      <View style={{ height: space.xl }} />
      <EnTete surtitre="SÉCURITÉ" titre={annonce ? 'Signaler l’annonce' : 'Signaler ce membre'} />
      <GlassCard strong>
        <Text style={[type.body, { marginBottom: space.md }]}>Pourquoi ? Ton signalement reste anonyme.</Text>
        {MOTIFS.map((m) => (
          <Pressable key={m} onPress={() => setMotif(m)} style={[styles.motif, motif === m && styles.motifActif]}
            accessibilityRole="radio" accessibilityState={{ selected: motif === m }}>
            <Ionicons name={motif === m ? 'radio-button-on' : 'radio-button-off'} size={20} color={colors.accent} />
            <Text style={[type.headline, { fontSize: 15 }]}>{m}</Text>
          </Pressable>
        ))}
        <TextInput value={details} onChangeText={setDetails} placeholder="Précisions (facultatif)" multiline maxLength={1000}
          placeholderTextColor={colors.textMuted} style={styles.zone} />
        {membre ? (
          <Pressable onPress={() => setAussiBloquer((v) => !v)} style={styles.bloquer} accessibilityRole="checkbox" accessibilityState={{ checked: aussiBloquer }}>
            <Ionicons name={aussiBloquer ? 'checkbox' : 'square-outline'} size={22} color={colors.accent} />
            <Text style={type.body}>Bloquer aussi ce membre</Text>
          </Pressable>
        ) : null}
        <Erreur texte={erreur} />
        <View style={{ gap: space.md, marginTop: space.sm }}>
          {envoi ? <ActivityIndicator color={colors.accent} /> : <GradientButton label="Envoyer le signalement" onPress={envoyer} />}
          <GlassButton label="Annuler" onPress={() => router.back()} />
        </View>
      </GlassCard>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  motif: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 11, paddingHorizontal: space.md, borderRadius: radius.md },
  motifActif: { backgroundColor: 'rgba(255,255,255,0.75)' },
  zone: { minHeight: 80, textAlignVertical: 'top', padding: space.md, fontSize: 15, color: colors.text, marginTop: space.md, marginBottom: space.md,
    backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: radius.md, borderWidth: 1.5, borderColor: '#FFFFFF', borderBottomColor: colors.glassEdgeDark },
  bloquer: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md },
});
