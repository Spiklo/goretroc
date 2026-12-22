import { Parrainage } from '@/components/Parrainage';
import { useCallback, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, type Href } from 'expo-router';
import { GrilleAnnonces } from '@/components/AnnonceCard';
import { Annonce, mesAnnonces } from '@/data/annonces';
import type { ComponentProps } from 'react';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { useBlocages } from '@/state/blocages';
import { donStripePossible, ouvrirDon } from '@/lib/dons';
import { colors, space, type } from '@/theme';

type Ligne = { icone: ComponentProps<typeof Ionicons>['name']; label: string; href?: Href; etape?: string };
const LIGNES: Ligne[] = [
  { icone: 'sparkles-outline', label: 'Notre mission', href: '/mission' },
  { icone: 'document-text-outline', label: "Conditions générales d'utilisation", href: '/cgu' },
  { icone: 'shield-checkmark-outline', label: 'Politique de confidentialité', href: '/confidentialite' },
  { icone: 'notifications-outline', label: 'Notifications sur le téléphone', etape: 'Avec l’app iPhone' },
];

export default function Profil() {
  const { chargement, session, profil, doitRejoindre, estAdmin, deconnecter, supprimerCompte } = useSession();
  const [suppression, setSuppression] = useState(false);
  const { bloques, toutDebloquer } = useBlocages();
  const [miennes, setMiennes] = useState<Annonce[]>([]);

  useFocusEffect(useCallback(() => {
    if (profil?.id) mesAnnonces(profil.id).then(setMiennes).catch(() => {});
    else setMiennes([]);
  }, [profil?.id]));

  function demanderSuppression() {
    alerte(
      'Supprimer mon compte',
      'Tes annonces, photos, favoris et messages GORETROC seront effacés définitivement. Cette action ne peut pas être annulée.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive',
          onPress: async () => {
            setSuppression(true);
            try { await supprimerCompte(); alerte('Compte supprimé', 'Ton compte GORETROC a été supprimé.'); }
            catch (e) { alerte('Suppression impossible', messageErreur(e)); }
            finally { setSuppression(false); }
          },
        },
      ],
    );
  }

  const don = donStripePossible ? (
    <GlassCard strong style={{ marginTop: space.xl }}>
      <View style={styles.donTete}>
        <View style={styles.donIcone}><Ionicons name="heart" size={22} color={colors.danger} /></View>
        <View style={{ flex: 1 }}>
          <Text style={type.headline}>Soutenir GORETROC</Text>
          <Text style={type.small}>Paiement sécurisé par Stripe</Text>
        </View>
      </View>
      <Text style={[type.body, { marginVertical: space.md }]}>
        GORETROC est gratuite et sans publicité. Un don, même petit, aide à l’améliorer et à la faire connaître.
      </Text>
      <GradientButton label="Faire un don" onPress={ouvrirDon} />
    </GlassCard>
  ) : null;

  const liens = (
    <GlassCard style={{ marginTop: space.xl }}>
      {LIGNES.map((l, i) => (
        <Pressable key={l.label} disabled={!l.href} onPress={() => l.href && router.push(l.href)}
          style={[styles.ligne, i > 0 && styles.separateur]} accessibilityRole="button">
          <Ionicons name={l.icone} size={20} color={colors.accent} />
          <Text style={[type.headline, { flex: 1, fontSize: 15 }]}>{l.label}</Text>
          {l.etape ? <Text style={styles.etape}>{l.etape}</Text> : <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
        </Pressable>
      ))}
    </GlassCard>
  );

  if (chargement) {
    return <Ecran><ActivityIndicator style={{ marginTop: 120 }} color={colors.accent} /></Ecran>;
  }

  if (!session || doitRejoindre) {
    return (
      <Ecran>
        <EnTete surtitre="VOTRE ESPACE" titre="Profil" />
        <Prochainement
          icone="person-circle-outline"
          titre={doitRejoindre ? 'Encore une étape' : 'Rejoins GORETROC'}
          texte={doitRejoindre
            ? 'Choisis ton pseudo et accepte les conditions pour utiliser GORETROC.'
            : 'Crée ton compte gratuit pour publier, échanger et discuter avec tes voisins.'}
        >
          <GradientButton label={doitRejoindre ? 'Continuer' : 'Commencer'} onPress={() => router.push('/connexion')} />
          {doitRejoindre ? <GlassButton label="Se déconnecter" onPress={deconnecter} /> : null}
        </Prochainement>
        {don}
        {liens}
      </Ecran>
    );
  }

  return (
    <Ecran>
      <EnTete surtitre="VOTRE ESPACE" titre="Profil" />
      <GlassCard strong>
        <View style={styles.identite}>
          <LinearGradient colors={colors.gradient} style={styles.avatar}>
            <Text style={styles.avatarTexte}>{profil?.username.charAt(0).toUpperCase()}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={type.title}>{profil?.username}</Text>
            <Text style={type.small}>
              {profil?.account_type === 'professionnel' ? 'Compte professionnel' : 'Compte particulier'} · {session.user.email}
            </Text>
          </View>
        </View>
      </GlassCard>
      <Text style={[type.title, { marginTop: space.xl, marginBottom: space.md }]}>Mes annonces ({miennes.length})</Text>
      {miennes.length ? (
        <GrilleAnnonces annonces={miennes} />
      ) : (
        <GlassCard>
          <Text style={[type.body, { textAlign: 'center' }]}>Tu n’as pas encore publié d’annonce.</Text>
          <View style={{ marginTop: space.md }}><GradientButton label="Déposer une annonce" onPress={() => router.push('/deposer')} /></View>
        </GlassCard>
      )}
      {don}
      <Parrainage />
      {liens}
      <View style={{ gap: space.md, marginTop: space.xl }}>
        <GlassButton label="Mes alertes de recherche" onPress={() => router.push('/alertes')} />
        {estAdmin ? <GradientButton label="Modération des signalements" onPress={() => router.push('/moderation')} /> : null}
        {bloques.length ? (
          <GlassButton label={`Débloquer ${bloques.length} membre${bloques.length > 1 ? 's' : ''}`}
            onPress={() => toutDebloquer().catch((e) => alerte('Erreur', messageErreur(e)))} />
        ) : null}
        <GlassButton label="Se déconnecter" onPress={deconnecter} />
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
  ligne: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  separateur: { borderTopWidth: 1, borderTopColor: 'rgba(16,35,29,0.07)' },
  etape: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  identite: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  avatarTexte: { color: colors.onIce, fontSize: 24, fontWeight: '800' },
  donTete: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  donIcone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  supprimer: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  supprimerTexte: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
