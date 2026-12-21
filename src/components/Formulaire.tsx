import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius, space } from '@/theme';

export function Champ({ label, motDePasse, ...props }: TextInputProps & { label: string; motDePasse?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ marginBottom: space.md }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.champ}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          secureTextEntry={motDePasse && !visible}
          {...props}
        />
        {motDePasse ? (
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={10}
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSoft} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function Case({ coche, onPress, children }: { coche: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={styles.case} accessibilityRole="checkbox" accessibilityState={{ checked: coche }}>
      <View style={[styles.boite, coche && styles.boiteCochee]}>
        {coche ? <Ionicons name="checkmark" size={16} color={colors.white} /> : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function Segment<T extends string>({ options, valeur, onChange }: {
  options: { cle: T; label: string }[]; valeur: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const actif = o.cle === valeur;
        return (
          <Pressable key={o.cle} onPress={() => onChange(o.cle)} style={[styles.segItem, actif && styles.segActif]}
            accessibilityRole="button" accessibilityState={{ selected: actif }}>
            <Text style={[styles.segTexte, actif && { color: colors.text, fontWeight: '700' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Erreur({ texte }: { texte: string }) {
  if (!texte) return null;
  return (
    <View style={styles.erreur} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.erreurTexte}>{texte}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.textSoft, marginBottom: 6, marginLeft: 4 },
  champ: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 52, paddingHorizontal: space.lg,
    backgroundColor: colors.glassStrong, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: colors.glassBorder, borderBottomColor: colors.glassEdgeDark,
  },
  input: { flex: 1, fontSize: 16, color: colors.text },
  case: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', marginVertical: space.sm },
  boite: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.textMuted,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStrong, marginTop: 1,
  },
  boiteCochee: { backgroundColor: colors.accent, borderColor: colors.accent },
  segment: {
    flexDirection: 'row', backgroundColor: 'rgba(30,34,40,0.06)', borderRadius: radius.pill, padding: 4, marginBottom: space.lg,
  },
  segItem: { flex: 1, paddingVertical: 10, borderRadius: radius.pill, alignItems: 'center' },
  segActif: { backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segTexte: { fontSize: 14, color: colors.textSoft, fontWeight: '600' },
  erreur: {
    flexDirection: 'row', gap: space.sm, alignItems: 'center', padding: space.md, borderRadius: radius.md,
    backgroundColor: 'rgba(229,72,77,0.08)', marginBottom: space.md,
  },
  erreurTexte: { flex: 1, color: colors.danger, fontSize: 14 },
});
