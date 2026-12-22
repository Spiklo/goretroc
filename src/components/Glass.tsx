import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadow, space } from '@/theme';

/** Fond « verre glacé » : gris-bleu froid, halos et traînées de lumière en diagonale. */
export function AuroraBackground({ children }: { children?: ReactNode }) {
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient
        colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.halo, { top: -140, left: -110, backgroundColor: colors.auroraMint, opacity: 0.85 }]} />
      <View style={[styles.halo, { top: 260, right: -170, backgroundColor: colors.auroraSky, opacity: 0.7 }]} />
      <View style={[styles.halo, { bottom: -180, left: -40, backgroundColor: colors.auroraLilac, opacity: 0.55 }]} />
      {/* lueur menthe, la touche « aurore » */}
      <View style={[styles.halo, { top: 40, right: -120, width: 300, height: 300, backgroundColor: '#9FEEDD', opacity: 0.35 }]} />
      {/* traînées de lumière, comme sur le verre de l'icône */}
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={[styles.trainee, { top: 120, width: 220 }]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={[styles.trainee, { top: 420, width: 120 }]}
      />
      <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

/** Carte en verre givré, bord biseauté blanc et reflet. */
export function GlassCard({
  children,
  style,
  strong,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
}) {
  return (
    <View style={[styles.cardShadow, style]}>
      <BlurView intensity={strong ? 70 : 55} tint="light" style={styles.cardBlur}>
        <View style={[styles.cardInner, { backgroundColor: strong ? colors.glassStrong : colors.glass }]}>
          {/* reflet diagonal glacé */}
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0)']}
            locations={[0, 0.35, 0.7]}
            start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* biseau intérieur : deuxième liseré lumineux */}
          <View pointerEvents="none" style={styles.biseau} />
          {children}
        </View>
      </BlurView>
    </View>
  );
}

/** Bouton principal : dégradé menthe aurore, texte blanc, reflet de verre. */
export function GradientButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
      <LinearGradient colors={colors.action} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientBtn}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']}
          style={styles.btnReflet}
        />
        <Text style={styles.gradientLabel}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

/** Bouton secondaire en verre plus transparent. */
export function GlassButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.glassBtn, pressed && { opacity: 0.7 }]}>
      <Text style={styles.glassLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', width: 380, height: 380, borderRadius: 190 },
  trainee: { position: 'absolute', left: -200, right: -200, height: 70, transform: [{ rotate: '-32deg' }] },
  cardShadow: { borderRadius: radius.lg, ...shadow },
  cardBlur: { borderRadius: radius.lg, overflow: 'hidden' },
  cardInner: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.glassBorder,
    borderRightColor: 'rgba(255,255,255,0.7)',
    borderBottomColor: colors.glassEdgeDark,
    padding: space.lg,
  },
  biseau: {
    position: 'absolute', top: 3, left: 3, right: 3, bottom: 3,
    borderRadius: radius.lg - 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)',
  },
  gradientBtn: {
    borderRadius: radius.pill,
    paddingVertical: 15,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    borderBottomColor: 'rgba(11,127,115,0.5)',
    shadowColor: '#0E9F8E', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  btnReflet: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%' },
  gradientLabel: { color: colors.onAction, fontSize: 16, fontWeight: '800', textAlign: 'center', letterSpacing: 0.2 },
  glassBtn: {
    borderRadius: radius.pill,
    paddingVertical: 14,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.32)',
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    borderBottomColor: colors.glassEdgeDark,
  },
  glassLabel: { color: colors.accent, fontSize: 16, fontWeight: '700' },
});
