import { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AuroraBackground, GlassCard } from './Glass';
import { colors, space, type } from '@/theme';
import { useEcranLarge } from '@/lib/ecranLarge';
import type { ComponentProps } from 'react';

/** Écran standard : fond aurore + défilement. */
export function Ecran({ children }: { children: ReactNode }) {
  const large = useEcranLarge();
  return (
    <View style={{ flex: 1 }}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, large && styles.contentLarge]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export function EnTete({ surtitre, titre }: { surtitre: string; titre: string }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <Text style={type.caption}>{surtitre}</Text>
      <Text style={[type.display, { marginTop: 4 }]}>{titre}</Text>
    </View>
  );
}

/** Bloc « bientôt disponible » honnête, utilisé tant qu'une fonction n'est pas branchée. */
export function Prochainement({
  icone,
  titre,
  texte,
  children,
}: {
  icone: ComponentProps<typeof Ionicons>['name'];
  titre: string;
  texte: string;
  children?: ReactNode;
}) {
  return (
    <GlassCard strong>
      <View style={styles.iconeRond}>
        <Ionicons name={icone} size={28} color={colors.accent} />
      </View>
      <Text style={[type.title, { textAlign: 'center' }]}>{titre}</Text>
      <Text style={[type.body, { textAlign: 'center', marginTop: space.sm }]}>{texte}</Text>
      {children ? <View style={{ marginTop: space.xl, gap: space.md }}>{children}</View> : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, paddingBottom: 140 },
  contentLarge: { width: '100%', maxWidth: 860, alignSelf: 'center', paddingTop: space.xxl, paddingBottom: 60 },
  iconeRond: {
    alignSelf: 'center', width: 64, height: 64, borderRadius: 32, marginBottom: space.lg,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(58,63,71,0.08)',
  },
});
