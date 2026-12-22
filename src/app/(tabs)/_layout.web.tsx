import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { colors } from '@/theme';
import { useEcranLarge } from '@/lib/ecranLarge';

type Icone = ComponentProps<typeof Ionicons>['name'];
const icone = (plein: Icone, vide: Icone) =>
  ({ focused, color }: { focused: boolean; color: ColorValue }) => <Ionicons name={focused ? plein : vide} size={23} color={typeof color === 'string' ? color : colors.textMuted} />;

/**
 * Version web (navigateur) : barre d'onglets en bas, en verre clair,
 * comme sur iPhone. L'app iPhone garde la barre native d'Apple (_layout.tsx).
 */
export default function TabsLayoutWeb() {
  // sur grand écran, la barre du haut du site remplace les onglets du bas
  const large = useEcranLarge();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accentDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: large ? { display: 'none' } : {
          position: 'absolute', left: 12, right: 12, bottom: 12, height: 66, paddingTop: 6, paddingBottom: 8,
          borderRadius: 33, borderTopWidth: 0,
          backgroundColor: 'rgba(246,249,255,0.82)',
          borderWidth: 2, borderColor: '#FFFFFF', borderBottomColor: colors.glassEdgeDark,
          shadowColor: colors.glassShadow, shadowOpacity: 0.22, shadowRadius: 20, shadowOffset: { width: 0, height: 10 },
          // @ts-expect-error propriété CSS propre au web
          backdropFilter: 'blur(20px) saturate(140%)',
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icone('home', 'home-outline') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icone('chatbubbles', 'chatbubbles-outline') }} />
      <Tabs.Screen name="deposer" options={{ title: 'Déposer', tabBarIcon: icone('add-circle', 'add-circle-outline') }} />
      <Tabs.Screen name="favoris" options={{ title: 'Favoris', tabBarIcon: icone('heart', 'heart-outline') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icone('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
