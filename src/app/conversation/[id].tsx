import { useCallback, useEffect, useRef, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { AuroraBackground } from '@/components/Glass';
import { envoyerMessage, lireConversation, listerMessages, Message } from '@/data/messagerie';
import { messageErreur, supabase } from '@/lib/supabase';
import { marquerConversationLue } from '@/data/notifications';
import { useBlocages } from '@/state/blocages';
import { useNotifications } from '@/state/notifications';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

type Infos = Awaited<ReturnType<typeof lireConversation>>;

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useSession();
  const { bloquer } = useBlocages();
  const { recompter } = useNotifications();
  const [infos, setInfos] = useState<Infos>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [chargement, setChargement] = useState(true);
  const defil = useRef<ScrollViewInstance>(null);

  const recharger = useCallback(async () => {
    if (!id) return;
    try { setMessages(await listerMessages(id)); } catch { /* réseau : on réessaie au prochain tour */ }
  }, [id]);

  useEffect(() => {
    if (!id || !profil) return;
    lireConversation(id, profil.id).then(setInfos).finally(() => setChargement(false));
    recharger();
    // messages instantanés (temps réel), avec une vérification de secours toutes les 20 s
    const canal = supabase.channel(`gt-conv-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'gt_messages', filter: `conversation_id=eq.${id}` },
        (p) => {
          const m = p.new as { id: string; sender_id: string; content: string; created_at: string };
          setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, { id: m.id, auteur: m.sender_id, texte: m.content, le: m.created_at }]);
        })
      .subscribe();
    const t = setInterval(recharger, 20000);
    return () => { clearInterval(t); supabase.removeChannel(canal); };
  }, [id, profil, recharger]);

  // lire la conversation éteint sa notification, aussi pour un message reçu pendant qu'elle est ouverte
  const nbMessages = messages.length;
  useEffect(() => {
    if (!id || !profil || !nbMessages) return;
    marquerConversationLue(id).then(recompter).catch(() => { /* sans gravité : elle restera non lue */ });
  }, [id, profil, nbMessages, recompter]);

  async function envoyer() {
    if (!texte.trim() || !profil || !id) return;
    setEnvoi(true);
    try { await envoyerMessage(id, profil.id, texte); setTexte(''); await recharger(); }
    catch (e) { alerte('Envoi impossible', messageErreur(e)); }
    finally { setEnvoi(false); }
  }

  function options() {
    if (!infos) return;
    alerte(infos.autreNom, undefined, [
      { text: 'Laisser un avis', onPress: () => router.push({ pathname: '/avis/[conv]', params: { conv: infos.id, nom: infos.autreNom } }) },
      { text: 'Signaler ce membre', onPress: () => router.push({ pathname: '/signaler', params: { membre: infos.autreId, conv: infos.id } }) },
      { text: 'Bloquer ce membre', style: 'destructive', onPress: () => alerte(
        `Bloquer ${infos.autreNom} ?`,
        'Tu ne verras plus ses annonces ni ses messages, et vous ne pourrez plus vous écrire.',
        [{ text: 'Annuler', style: 'cancel' }, { text: 'Bloquer', style: 'destructive', onPress: async () => {
          try { await bloquer(infos.autreId); router.back(); } catch (e) { alerte('Blocage impossible', messageErreur(e)); }
        } }],
      ) },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  return (
    <View style={{ flex: 1 }}>
      <AuroraBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={10}>
          <View style={styles.entete}>
            <View style={{ flex: 1 }}>
              <Text style={type.title} numberOfLines={1}>{infos?.autreNom ?? ' '}</Text>
              <Text style={type.small} numberOfLines={1}>{infos?.titreAnnonce ?? ''}</Text>
            </View>
            <Pressable onPress={options} hitSlop={10} accessibilityLabel="Avis, signaler ou bloquer" style={styles.btnOptions}>
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
            </Pressable>
          </View>

          {chargement ? <ActivityIndicator color={colors.accent} style={{ marginTop: space.xl }} /> : (
            <ScrollView ref={defil} contentContainerStyle={{ padding: space.lg, gap: space.sm }}
              onContentSizeChange={() => defil.current?.scrollToEnd({ animated: false })}>
              {messages.length === 0 ? (
                <Text style={[type.small, { textAlign: 'center', marginTop: space.xl }]}>
                  Présente-toi et propose un lieu de rencontre public. Ne partage jamais tes coordonnées bancaires.
                </Text>
              ) : messages.map((m) => {
                const moi = m.auteur === profil?.id;
                return (
                  <View key={m.id} style={[styles.bulle, moi ? styles.moi : styles.autre]}>
                    <Text style={styles.texte}>{m.texte}</Text>
                    <Text style={styles.heure}>{new Date(m.le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.saisie}>
            <TextInput value={texte} onChangeText={setTexte} placeholder="Écrire un message…" placeholderTextColor={colors.textMuted}
              style={styles.champ} multiline maxLength={2000} accessibilityLabel="Message" />
            <Pressable onPress={envoyer} disabled={envoi || !texte.trim()} style={[styles.envoyer, (!texte.trim() || envoi) && { opacity: 0.5 }]}
              accessibilityLabel="Envoyer">
              {envoi ? <ActivityIndicator color={colors.accent} /> : <Ionicons name="arrow-up" size={20} color={colors.surMarque} />}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl, paddingTop: 44, paddingBottom: space.md },
  btnOptions: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.carte, borderWidth: 1.5, borderColor: colors.bord },
  bulle: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1.5 },
  moi: { alignSelf: 'flex-end', backgroundColor: colors.marquePale, borderColor: colors.marquePale, borderBottomRightRadius: 6 },
  autre: { alignSelf: 'flex-start', backgroundColor: colors.carte, borderColor: colors.bord, borderBottomLeftRadius: 6 },
  texte: { fontSize: 15, color: colors.text, lineHeight: 20 },
  heure: { fontSize: 11, color: colors.textMuted, marginTop: 3, alignSelf: 'flex-end' },
  saisie: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.md, marginHorizontal: space.md, marginBottom: space.sm,
    borderRadius: radius.lg, backgroundColor: colors.carte, borderWidth: 1, borderColor: colors.bord },
  champ: { flex: 1, fontSize: 16, color: colors.text, maxHeight: 120, paddingVertical: 8, paddingHorizontal: 6 },
  envoyer: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.marque },
});
