import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { Erreur, Segment } from '@/components/Formulaire';
import { TYPES, TypeAnnonce } from '@/data/annonces';
import { colors, radius, space, type } from '@/theme';

/** Prépare titre et description à partir d'une phrase, puis ouvre le formulaire pré-rempli. */
function preparer(idee: string, t: TypeAnnonce) {
  const propre = idee.trim().replace(/\s+/g, ' ');
  const sansDebut = propre.replace(/^(je\s+(donne|propose|échange|echange|cherche)\s+)/i, '');
  const titre = (sansDebut.charAt(0).toUpperCase() + sansDebut.slice(1)).replace(/[.!]+$/, '').slice(0, 60);
  const fin = t === 'Don'
    ? 'À donner gratuitement, à venir récupérer.'
    : t === 'Service'
      ? 'Je propose ce coup de main en échange d’un service ou d’un objet.'
      : 'Je l’échange volontiers contre un objet ou un service : faites-moi une proposition.';
  const description = `${propre.charAt(0).toUpperCase() + propre.slice(1).replace(/[.!]*$/, '.')} En bon état. ${fin} Contactez-moi par la messagerie GORETROC.`;
  return { titre, description: description.slice(0, 2000) };
}

export default function AideRedaction() {
  const [idee, setIdee] = useState('');
  const [t, setT] = useState<TypeAnnonce>('Echange');
  const [erreur, setErreur] = useState('');

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="ON T’AIDE" titre="Aide à la rédaction" />
      <GlassCard strong>
        <Text style={[type.body, { marginBottom: space.md }]}>
          Décris en quelques mots ton objet ou ton service. On prépare le titre et la description, que tu pourras modifier.
        </Text>
        <Segment<TypeAnnonce> options={TYPES.map((x) => ({ cle: x.cle, label: x.label }))} valeur={t} onChange={setT} />
        <TextInput value={idee} onChangeText={setIdee} multiline maxLength={500} style={styles.zone}
          placeholder="Ex. : je donne une table en bois, 4 chaises, un peu rayée…" placeholderTextColor={colors.textMuted}
          accessibilityLabel="Ton idée d’annonce" />
        <Erreur texte={erreur} />
        <GradientButton label="Préparer mon annonce" onPress={() => {
          if (idee.trim().length < 5) { setErreur('Décris d’abord ton objet ou ton service.'); return; }
          const p = preparer(idee, t);
          router.push({ pathname: '/deposer', params: { titre: p.titre, description: p.description, type: t } });
        }} />
      </GlassCard>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  zone: {
    minHeight: 110, textAlignVertical: 'top', padding: space.lg, fontSize: 16, color: colors.text, marginBottom: space.md,
    backgroundColor: colors.glassStrong, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.glassBorder, borderBottomColor: colors.glassEdgeDark,
  },
});
