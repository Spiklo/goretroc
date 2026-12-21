import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FavorisProvider } from '@/state/favoris';
import { SessionProvider } from '@/state/session';
import { BlocagesProvider } from '@/state/blocages';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
      <BlocagesProvider>
      <FavorisProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bgTop } }}>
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
          <Stack.Screen name="mot-de-passe" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="express" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
          <Stack.Screen name="aide-redaction" options={{ title: '', headerTransparent: true, headerBackTitle: 'Accueil', headerTintColor: colors.accentDark }} />
          <Stack.Screen name="securite" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
          <Stack.Screen name="signaler" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="cgu" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
          <Stack.Screen name="confidentialite" options={{ title: '', headerTransparent: true, headerBackTitle: 'Retour', headerTintColor: colors.accentDark }} />
        </Stack>
      </FavorisProvider>
      </BlocagesProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
