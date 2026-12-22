import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Ecran } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { colors, radius, space, type } from '@/theme';

type Icone = ComponentProps<typeof Ionicons>['name'];
const ENGAGEMENTS: { icone: Icone; titre: string; texte: string }[] = [
  { icone: 'leaf-outline', titre: 'Faire durer les objets', texte: 'Chaque objet échangé ou donné, c’est un objet de moins à la poubelle et un achat neuf évité.' },
  { icone: 'gift-outline', titre: 'Gratuit, sans commission', texte: 'Déposer, échanger, donner : tout est gratuit. GORETROC vit uniquement des dons de celles et ceux qui veulent le soutenir.' },
  { icone: 'people-outline', titre: 'Recréer du lien local', texte: 'Le troc, c’est aussi rencontrer ses voisins, s’entraider et rendre service près de chez soi.' },
  { icone: 'shield-checkmark-outline', titre: 'Échanger en confiance', texte: 'Avis après échange, signalements, blocage, modération : la sécurité de chacun passe avant tout.' },
  { icone: 'lock-closed-outline', titre: 'Respecter ta vie privée', texte: 'Pas de publicité, pas de revente de données. Ta position n’est jamais montrée précisément.' },
];

/** Page « Notre mission » : la raison d'être de GORETROC et ses engagements. */
export default function Mission() {
  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <LinearGradient colors={['#0B2A30', '#0B1D24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.surtitre}>NOTRE MISSION</Text>
        <Text style={styles.citation}>« Faire circuler les bonnes choses entre voisins, pour que chacun vive mieux, sans dépenser plus. »</Text>
      </LinearGradient>

      <GlassCard strong style={{ marginBottom: space.xl }}>
        <Text style={type.title}>Le bon pour tous, tout près de chez toi</Text>
        <Text style={[type.body, { marginTop: space.sm }]}>
          Chez nous, on pense qu’un objet qui dort au fond d’un placard peut faire le bonheur d’un voisin. GORETROC rend le troc, le don et l’entraide aussi simples qu’un message : tu déposes, tu proposes un échange, tu te retrouves en bas de chez toi.
        </Text>
      </GlassCard>

      <Text style={[type.caption, { marginBottom: space.md }]}>NOS ENGAGEMENTS</Text>
      {ENGAGEMENTS.map((e) => (
        <View key={e.titre} style={styles.ligne}>
          <View style={styles.rond}><Ionicons name={e.icone} size={22} color={colors.mintDark} /></View>
          <View style={{ flex: 1 }}>
            <Text style={type.headline}>{e.titre}</Text>
            <Text style={[type.body, { marginTop: 2 }]}>{e.texte}</Text>
          </View>
        </View>
      ))}

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <GradientButton label="Déposer ma première annonce" onPress={() => router.push('/deposer')} />
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: space.xl, marginBottom: space.xl },
  surtitre: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4, color: '#7FE8D3' },
  citation: { fontSize: 25, lineHeight: 33, fontWeight: '800', color: colors.white, marginTop: space.sm },
  ligne: { flexDirection: 'row', gap: space.md, padding: space.lg, marginBottom: space.md, backgroundColor: '#FFFFFF', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(92,102,122,0.12)' },
  rond: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.mintSoft, alignItems: 'center', justifyContent: 'center' },
});
