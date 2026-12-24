import { Stack } from 'expo-router';
import { View } from 'react-native';
import { BarreSite } from '@/components/BarreSite';
import { useEcranLarge } from '@/lib/ecranLarge';
import { useEffect } from 'react';
import { retenirParrainDepuisLien } from '@/lib/parrainage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FavorisProvider } from '@/state/favoris';
import { SessionProvider, useSession } from '@/state/session';
import { BlocagesProvider } from '@/state/blocages';
import { NotificationsProvider } from '@/state/notifications';
import { colors } from '@/theme';

export default function RootLayout() {
  useEffect(() => { retenirParrainDepuisLien(); }, []);
  return (
    <SafeAreaProvider>
      <SessionProvider>
      <BlocagesProvider>
      <FavorisProvider>
      <NotificationsProvider>
        <Navigation />
      </NotificationsProvider>
      </FavorisProvider>
      </BlocagesProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}

/**
 * Tant qu'un membre n'a pas accepté les conditions en vigueur, il ne voit que
 * l'écran d'accord, les deux textes et le changement de mot de passe.
 * Un visiteur sans compte n'est pas concerné.
 */
function Navigation() {
  const large = useEcranLarge();
  const { doitAccepter } = useSession();
  return (
    <>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        {large && !doitAccepter ? <BarreSite /> : null}
        <Stack screenOptions={{ contentStyle: { backgroundColor: colors.fond } }}>
          <Stack.Protected guard={!doitAccepter} redirectTo="nouvel-accord">
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="annonce/[id]"
              options={{
                title: '',
                headerTransparent: true,
                headerBackTitle: 'Retour',
                headerTintColor: colors.accentDark,
              }}
            />
            <Stack.Screen name="connexion" options={{ presentation: 'modal', headerShown: false }} />
            <Stack.Screen name="conversation/[id]" options={{ title: '', headerTransparent: true, headerBackTitle: 'Messages', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="modifier/[id]" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="moderation" options={{ title: '', headerTransparent: true, headerBackTitle: 'Profil', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="express" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="autour" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="dons" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="aide-redaction" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="securite" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="proposer/[id]" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="avis/[conv]" options={{ presentation: 'modal', title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="mission" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="alertes" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="notifications" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="reglages-notifications" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
            <Stack.Screen name="signaler" options={{ presentation: 'modal', headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={doitAccepter} redirectTo="(tabs)">
            <Stack.Screen name="nouvel-accord" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Screen name="mot-de-passe" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="cgu" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
          <Stack.Screen name="confidentialite" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
        </Stack>
      </View>
    </>
  );
}
