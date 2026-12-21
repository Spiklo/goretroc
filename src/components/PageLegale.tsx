import { Text, View } from 'react-native';
import { Ecran, EnTete } from './Ecran';
import { GlassCard } from './Glass';
import { MAJ, Section } from '@/data/legal';
import { space, type } from '@/theme';

export function PageLegale({ surtitre, titre, sections }: { surtitre: string; titre: string; sections: Section[] }) {
  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre={surtitre} titre={titre} />
      <GlassCard strong>
        <Text style={[type.small, { marginBottom: space.md }]}>Mise à jour : {MAJ}</Text>
        {sections.map((s) => (
          <View key={s.titre} style={{ marginBottom: space.lg }}>
            <Text style={[type.headline, { marginBottom: 4 }]}>{s.titre}</Text>
            <Text style={type.body}>{s.texte}</Text>
          </View>
        ))}
      </GlassCard>
    </Ecran>
  );
}
