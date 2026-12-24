import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import type { ComponentProps } from 'react';
import { CATEGORIES } from '@/data/annonces';
import { Pastille } from '@/components/Cloche';
import { useNotifications } from '@/state/notifications';
import { useSession } from '@/state/session';
import { LARGEUR_SITE } from '@/lib/ecranLarge';
import { colors, radius, space } from '@/theme';

type Icone = ComponentProps<typeof Ionicons>['name'];

/**
 * Barre du haut du site (grand écran), sur le modèle des sites de petites annonces :
 * logo, bouton « Déposer une annonce », recherche, raccourcis, puis la ligne des catégories.
 */
export function BarreSite() {
  const chemin = usePathname();
  const params = useGlobalSearchParams<{ q?: string; categorie?: string }>();
  const { session } = useSession();
  const { nonLues, messagesNonLus } = useNotifications();
  const [saisie, setSaisie] = useState(typeof params.q === 'string' ? params.q : '');
  useEffect(() => { if (typeof params.q === 'string') setSaisie(params.q); }, [params.q]);

  const chercher = () => router.navigate({ pathname: '/', params: { q: saisie.trim(), categorie: typeof params.categorie === 'string' ? params.categorie : '' } });
  const lien = (icone: Icone, iconeActive: Icone, label: string, cible: '/messages' | '/favoris' | '/profil' | '/notifications', nombre = 0) => {
    const actif = chemin === cible;
    return (
      <Pressable key={cible} onPress={() => router.navigate(cible)} style={styles.lien} accessibilityRole="link">
        <View>
          <Ionicons name={actif ? iconeActive : icone} size={22} color={actif ? colors.accentDark : colors.textSoft} />
          <Pastille nombre={nombre} decalage={-14} />
        </View>
        <Text style={[styles.lienTexte, actif && { color: colors.accentDark, fontWeight: '800' }]}>{label}</Text>
      </Pressable>
    );
  };
  const catActive = chemin === '/' && typeof params.categorie === 'string' ? params.categorie : '';

  return (
    <View style={styles.barre}>
      <View style={styles.ligne}>
        <Pressable onPress={() => router.navigate({ pathname: '/', params: { q: '', categorie: '' } })} style={styles.marque} accessibilityRole="link" accessibilityLabel="Accueil GORETROC">
          <Image source={require('../../assets/logo.png')} style={styles.logo} />
          <Text style={styles.nom}>GORETROC</Text>
        </Pressable>

        <Pressable onPress={() => router.navigate('/deposer')} accessibilityRole="button">
          <View style={styles.deposer}>
            <Ionicons name="add-circle-outline" size={18} color={colors.surMarque} />
            <Text style={styles.deposerTexte}>Déposer une annonce</Text>
          </View>
        </Pressable>

        <View style={styles.recherche}>
          <TextInput value={saisie} onChangeText={setSaisie} onSubmitEditing={chercher} placeholder="Rechercher sur GORETROC"
            placeholderTextColor={colors.textMuted} style={styles.input} returnKeyType="search" accessibilityLabel="Rechercher une annonce" />
          <Pressable onPress={chercher} style={styles.loupe} accessibilityLabel="Lancer la recherche">
            <Ionicons name="search" size={17} color={colors.surMarque} />
          </Pressable>
        </View>

        <View style={styles.liens}>
          {lien('chatbubbles-outline', 'chatbubbles', 'Messages', '/messages', messagesNonLus)}
          {lien('notifications-outline', 'notifications', 'Notifications', '/notifications', nonLues)}
          {lien('heart-outline', 'heart', 'Favoris', '/favoris')}
          {session ? lien('person-circle-outline', 'person-circle', 'Mon compte', '/profil') : (
            <Pressable onPress={() => router.push('/connexion')} style={styles.lien} accessibilityRole="button">
              <Ionicons name="log-in-outline" size={22} color={colors.textSoft} />
              <Text style={styles.lienTexte}>Se connecter</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cats} contentContainerStyle={styles.catsContenu}>
        {CATEGORIES.map((c) => (
          <Pressable key={c} onPress={() => router.navigate({ pathname: '/', params: { categorie: catActive === c ? '' : c, q: saisie.trim() } })}>
            <Text style={[styles.cat, catActive === c && styles.catActive]}>{c}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  barre: {
    backgroundColor: colors.barre, borderBottomWidth: 1, borderBottomColor: colors.bord,
    shadowColor: colors.ombre, shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, zIndex: 10,
    // @ts-expect-error propriété CSS propre au web
    backdropFilter: 'blur(18px) saturate(140%)',
  },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: space.lg, width: '100%', maxWidth: LARGEUR_SITE, alignSelf: 'center', paddingHorizontal: space.xl, paddingTop: 14, paddingBottom: 10 },
  marque: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 10 },
  nom: { fontSize: 20, fontWeight: '800', letterSpacing: 1.5, color: colors.text },
  deposer: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.marque, paddingHorizontal: 16, height: 40, borderRadius: radius.sm },
  deposerTexte: { fontSize: 14, fontWeight: '800', color: colors.surMarque },
  recherche: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 42, borderRadius: radius.sm, backgroundColor: colors.carte, borderWidth: 1, borderColor: colors.bord, paddingLeft: 14, paddingRight: 4 },
  input: { flex: 1, fontSize: 16, color: colors.text, height: '100%' },
  loupe: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.marque, alignItems: 'center', justifyContent: 'center' },
  liens: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  lien: { alignItems: 'center', minWidth: 64 },
  lienTexte: { fontSize: 12, fontWeight: '600', color: colors.textSoft, marginTop: 2 },
  cats: { width: '100%', maxWidth: LARGEUR_SITE, alignSelf: 'center' },
  catsContenu: { paddingHorizontal: space.xl, gap: space.xl, paddingBottom: 10 },
  cat: { fontSize: 14, fontWeight: '600', color: colors.textSoft, paddingVertical: 4 },
  catActive: { color: colors.marqueFonce, fontWeight: '800', textDecorationLine: 'underline' },
});
