import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { quand } from '@/data/annonces';
import { listerNotifications, marquerLue, supprimerNotification, toutMarquerLu } from '@/data/notifications';
import { alerte } from '@/lib/alerte';
import { cible, Notification, TypeNotification } from '@/lib/notifications';
import { messageErreur } from '@/lib/supabase';
import { useNotifications } from '@/state/notifications';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

const ICONES: Record<TypeNotification, ComponentProps<typeof Ionicons>['name']> = {
  message: 'chatbubble-ellipses', favorite: 'heart', nearby: 'location',
};

/** Notifications du membre : messages reçus, favoris, nouvelles annonces dans sa ville. */
export default function Notifications() {
  const { profil } = useSession();
  const { nonLues, recompter } = useNotifications();
  const [liste, setListe] = useState<Notification[] | null>(null);
  const [erreur, setErreur] = useState('');

  // nonLues dans la liste des dépendances : une nouvelle notification s'affiche sans quitter la page
  useFocusEffect(useCallback(() => {
    if (!profil) return;
    listerNotifications().then((l) => { setListe(l); setErreur(''); }).catch((e) => setErreur(messageErreur(e)));
    recompter();
  }, [profil, nonLues, recompter]));

  function ouvrir(n: Notification) {
    if (!n.lue) {
      setListe((l) => l && l.map((x) => (x.id === n.id ? { ...x, lue: true } : x)));
      marquerLue(n.id).then(recompter).catch(() => { /* elle restera non lue, sans gravité */ });
    }
    const page = cible(n);
    if (page) router.push(page);
    else alerte('Notification', 'Cette annonce ou cette conversation n’existe plus.');
  }

  async function toutLire() {
    if (!profil) return;
    try {
      await toutMarquerLu(profil.id);
      setListe((l) => l && l.map((x) => ({ ...x, lue: true })));
      await recompter();
    } catch (e) { alerte('Erreur', messageErreur(e)); }
  }

  async function retirer(n: Notification) {
    try {
      await supprimerNotification(n.id);
      setListe((l) => l && l.filter((x) => x.id !== n.id));
      await recompter();
    } catch (e) { alerte('Erreur', messageErreur(e)); }
  }

  if (!profil) {
    return (
      <Ecran>
        <View style={{ height: space.xxl }} />
        <EnTete surtitre="NE RATE RIEN" titre="Notifications" />
        <Prochainement icone="notifications-outline" titre="Tes notifications" texte="Connecte-toi pour savoir quand on t’écrit ou qu’une annonce plaît.">
          <GradientButton label="Se connecter" onPress={() => router.push('/connexion')} />
        </Prochainement>
      </Ecran>
    );
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="NE RATE RIEN" titre="Notifications" />
      {liste?.some((n) => !n.lue) ? (
        <View style={{ marginBottom: space.lg }}><GlassButton label="Tout marquer comme lu" onPress={toutLire} /></View>
      ) : null}
      {erreur ? (
        <GlassCard><Text style={[type.body, { textAlign: 'center' }]}>{erreur}</Text></GlassCard>
      ) : liste === null ? (
        <ActivityIndicator color={colors.marqueFonce} />
      ) : liste.length === 0 ? (
        <Prochainement icone="notifications-outline" titre="Rien pour l’instant"
          texte="Tu verras ici les messages reçus, les annonces qui plaisent et les nouveautés de ta ville." />
      ) : liste.map((n) => (
        <View key={n.id} style={[styles.ligne, !n.lue && styles.nonLue]}>
          <Pressable onPress={() => ouvrir(n)} style={styles.zone} accessibilityRole="button"
            accessibilityLabel={`${n.lue ? '' : 'Non lue. '}${n.titre}${n.detail ? `, ${n.detail}` : ''}`}>
            <View style={styles.rond}><Ionicons name={ICONES[n.type]} size={20} color={colors.marqueFonce} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[type.headline, { fontSize: 15 }, !n.lue && { fontWeight: '800' }]} numberOfLines={2}>{n.titre}</Text>
              {n.detail ? <Text style={type.small} numberOfLines={1}>{n.detail}</Text> : null}
              <Text style={type.small}>{quand(n.le)}</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => retirer(n)} hitSlop={6} style={styles.supprimer} accessibilityRole="button" accessibilityLabel={`Supprimer la notification ${n.titre}`}>
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      <View style={{ gap: space.md, marginTop: space.xl }}>
        <GlassButton label="Choisir mes notifications" onPress={() => router.push('/reglages-notifications')} />
        <GlassButton label="Mes alertes de recherche" onPress={() => router.push('/alertes')} />
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, marginBottom: space.md,
    backgroundColor: colors.carte, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.bord,
  },
  nonLue: { borderColor: colors.marqueFonce, borderWidth: 1.5 },
  zone: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  rond: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.marquePale, alignItems: 'center', justifyContent: 'center' },
  supprimer: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
});
