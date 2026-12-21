import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { Conversation, listerConversations } from '@/data/messagerie';
import { quand } from '@/data/annonces';
import { messageErreur } from '@/lib/supabase';
import { useBlocages } from '@/state/blocages';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

export default function Messages() {
  const { profil } = useSession();
  const { bloques } = useBlocages();
  const [convs, setConvs] = useState<Conversation[] | null>(null);
  const [erreur, setErreur] = useState('');

  useFocusEffect(useCallback(() => {
    if (!profil) return;
    listerConversations(profil.id, bloques).then(setConvs).catch((e) => setErreur(messageErreur(e)));
  }, [profil, bloques]));

  if (!profil) {
    return (
      <Ecran>
        <EnTete surtitre="MESSAGERIE" titre="Messages" />
        <Prochainement icone="chatbubbles-outline" titre="Tes conversations" texte="Connecte-toi pour discuter avec les autres membres.">
          <GradientButton label="Commencer" onPress={() => router.push('/connexion')} />
        </Prochainement>
      </Ecran>
    );
  }

  return (
    <Ecran>
      <EnTete surtitre="MESSAGERIE" titre="Messages" />
      {erreur ? (
        <GlassCard><Text style={[type.body, { textAlign: 'center' }]}>{erreur}</Text></GlassCard>
      ) : convs === null ? (
        <ActivityIndicator color={colors.accent} />
      ) : convs.length === 0 ? (
        <Prochainement icone="chatbubbles-outline" titre="Aucune conversation"
          texte="Touche « Contacter » sur une annonce pour écrire à son auteur." />
      ) : (
        <GlassCard>
          {convs.map((c, i) => (
            <Pressable key={c.id} onPress={() => router.push({ pathname: '/conversation/[id]', params: { id: c.id } })}
              style={[styles.ligne, i > 0 && styles.sep]} accessibilityRole="button" accessibilityLabel={`Conversation avec ${c.autreNom}`}>
              <LinearGradient colors={colors.gradient} style={styles.avatar}>
                <Text style={styles.initiale}>{c.autreNom.charAt(0).toUpperCase()}</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
                  <Text style={[type.headline, { fontSize: 15, flex: 1 }]} numberOfLines={1}>{c.autreNom}</Text>
                  <Text style={type.small}>{quand(c.dernierLe)}</Text>
                </View>
                <Text style={[type.small, { fontWeight: '600', color: colors.textSoft }]} numberOfLines={1}>{c.titreAnnonce}</Text>
                <Text style={type.small} numberOfLines={1}>{c.dernier}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </GlassCard>
      )}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(30,37,51,0.08)' },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  initiale: { color: colors.onIce, fontSize: 18, fontWeight: '800' },
});
