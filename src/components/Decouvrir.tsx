import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useEcranLarge } from '@/lib/ecranLarge';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { GlassCard } from './Glass';
import { alerte } from '@/lib/alerte';
import { donStripePossible, ouvrirDon } from '@/lib/dons';
import { colors, space, type } from '@/theme';

type Icone = ComponentProps<typeof Ionicons>['name'];
export type ActionDecouvrir = 'autour' | 'express' | 'redaction' | 'dons' | 'partager' | 'securite' | 'soutenir';

const TUILES: { cle: ActionDecouvrir; icone: Icone; label: string }[] = [
  { cle: 'autour', icone: 'location-outline', label: 'Autour de moi' },
  { cle: 'express', icone: 'flash-outline', label: 'Troc Express' },
  { cle: 'redaction', icone: 'create-outline', label: 'Aide à la rédaction' },
  { cle: 'dons', icone: 'gift-outline', label: 'Dons gratuits' },
  { cle: 'partager', icone: 'share-social-outline', label: 'Partager l’app' },
  { cle: 'securite', icone: 'shield-checkmark-outline', label: 'Sécurité' },
  { cle: 'soutenir', icone: 'heart-outline', label: 'Soutenir GORETROC' },
];

const MESSAGE_PARTAGE = 'Découvre GORETROC : donne, échange et partage des services près de chez toi ! https://spiklo.github.io/goretroc/test/';

export async function partagerApp() {
  try {
    const nav = (globalThis as { navigator?: { share?: (d: { text: string }) => Promise<void>; clipboard?: { writeText: (t: string) => Promise<void> } } }).navigator;
    if ((globalThis as { document?: unknown }).document && nav) {
      if (nav.share) { await nav.share({ text: MESSAGE_PARTAGE }); return; }
      await nav.clipboard?.writeText(MESSAGE_PARTAGE);
      alerte('Lien copié', 'Le message de partage est copié : colle-le dans un SMS ou sur tes réseaux.');
      return;
    }
    await Share.share({ message: MESSAGE_PARTAGE });
  } catch { /* partage annulé */ }
}

export function Decouvrir({ onAction }: { onAction: (a: ActionDecouvrir) => void }) {
  const tuiles = TUILES.filter((t) => t.cle !== 'soutenir' || donStripePossible);
  // grand écran : toutes les tuiles sur une seule ligne
  const parLigne = useEcranLarge() ? tuiles.length : 2;
  const lignes: (typeof tuiles)[] = [];
  for (let i = 0; i < tuiles.length; i += parLigne) lignes.push(tuiles.slice(i, i + parLigne));
  return (
    <View style={{ marginBottom: space.xl }}>
      <Text style={type.caption}>EN UN GESTE</Text>
      <Text style={[type.title, { marginBottom: space.md }]}>Découvrir</Text>
      {lignes.map((ligne) => (
        <View key={ligne[0].cle} style={styles.ligne}>
          {ligne.map((t) => (
            <Pressable key={t.cle} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={t.label}
              onPress={() => (t.cle === 'partager' ? partagerApp() : t.cle === 'soutenir' ? ouvrirDon() : onAction(t.cle))}>
              {({ pressed }) => (
                <GlassCard style={{ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] }}>
                  <View style={styles.tuile}>
                    <View style={styles.rond}>
                      <Ionicons name={t.icone} size={24} color={t.cle === 'soutenir' ? colors.danger : colors.accentDark} />
                    </View>
                    <Text style={styles.label} numberOfLines={2}>{t.label}</Text>
                  </View>
                </GlassCard>
              )}
            </Pressable>
          ))}
          {ligne.length < parLigne ? Array.from({ length: parLigne - ligne.length }, (_, k) => <View key={k} style={{ flex: 1 }} />) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: space.md, marginBottom: space.md },
  tuile: { alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  rond: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1.5, borderColor: '#FFFFFF', borderBottomColor: colors.glassEdgeDark },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, textAlign: 'center' },
});
