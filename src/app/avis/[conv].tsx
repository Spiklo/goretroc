import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { laisserAvis } from '@/data/avis';
import { alerte } from '@/lib/alerte';
import { messageErreur } from '@/lib/supabase';
import { colors, radius, space, type } from '@/theme';

const LIBELLES = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Parfait'];

/** Laisser un avis sur un membre après une discussion. */
export default function LaisserAvis() {
  const { conv, nom } = useLocalSearchParams<{ conv: string; nom?: string }>();
  const [note, setNote] = useState(0);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function envoyer() {
    if (!note) { alerte('Note', 'Choisis une note de 1 à 5 étoiles.'); return; }
    setEnvoi(true);
    try {
      await laisserAvis(conv!, note, texte);
      alerte('Merci !', 'Ton avis aide toute la communauté à échanger en confiance.');
      router.back();
    } catch (e) { alerte('Avis impossible', messageErreur(e)); }
    finally { setEnvoi(false); }
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="APRÈS L’ÉCHANGE" titre={`Ton avis sur ${nom || 'ce membre'}`} />
      <GlassCard strong>
        <View style={styles.etoiles}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable key={i} onPress={() => setNote(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i} étoile${i > 1 ? 's' : ''}`}>
              <Ionicons name={note >= i ? 'star' : 'star-outline'} size={42} color="#F5B301" />
            </Pressable>
          ))}
        </View>
        <Text style={[type.headline, { textAlign: 'center', minHeight: 24 }]}>{LIBELLES[note]}</Text>
        <TextInput value={texte} onChangeText={setTexte} multiline maxLength={300} placeholder="Un mot sur l’échange (facultatif)"
          placeholderTextColor={colors.textMuted} style={styles.zone} accessibilityLabel="Commentaire" />
        <Text style={[type.small, { textAlign: 'right', marginBottom: space.lg }]}>{texte.length}/300</Text>
        {envoi ? <ActivityIndicator color={colors.mint} /> : <GradientButton label="Publier mon avis" onPress={envoyer} />}
        <Text style={[type.small, { textAlign: 'center', marginTop: space.md }]}>Ton avis est public et signé de ton pseudo. Reste respectueux.</Text>
      </GlassCard>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  etoiles: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: space.sm },
  zone: { minHeight: 100, borderRadius: radius.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(92,102,122,0.18)', padding: space.md, fontSize: 15, color: colors.text, marginTop: space.lg, textAlignVertical: 'top' },
});
