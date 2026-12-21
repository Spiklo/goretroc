import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard } from '@/components/Glass';
import { colors, space, type } from '@/theme';

type Conseil = { icone: ComponentProps<typeof Ionicons>['name']; titre: string; texte: string };
const CONSEILS: Conseil[] = [
  { icone: 'people-outline', titre: 'Rencontre dans un lieu public', texte: 'Donne rendez-vous en journée dans un endroit fréquenté (gare, mairie, café). Préviens un proche.' },
  { icone: 'card-outline', titre: 'Jamais de coordonnées bancaires', texte: 'GORETROC est fait pour donner et échanger. Ne communique jamais ta carte, ton RIB ni un code reçu par SMS.' },
  { icone: 'chatbubbles-outline', titre: 'Reste sur la messagerie GORETROC', texte: 'Méfie-toi de qui veut tout de suite passer par un autre site, un lien ou un numéro surtaxé.' },
  { icone: 'search-outline', titre: 'Vérifie l’objet avant l’échange', texte: 'Regarde l’état, essaie-le si possible. Un échange se fait d’un commun accord, sans pression.' },
  { icone: 'warning-outline', titre: 'Trop beau pour être vrai ?', texte: 'Un objet de valeur contre presque rien, une histoire pressante : c’est souvent une arnaque.' },
  { icone: 'flag-outline', titre: 'Signale et bloque', texte: 'Sur chaque annonce et dans chaque conversation, tu peux signaler un abus ou bloquer un membre. Les signalements sont examinés sous 24 heures.' },
  { icone: 'call-outline', titre: 'En cas de danger', texte: 'Appelle le 17 (police) ou le 112. Pour une escroquerie en ligne, tu peux aussi la signaler sur internet-signalement.gouv.fr.' },
];

export default function Securite() {
  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="ÉCHANGER SEREINEMENT" titre="Sécurité" />
      <GlassCard strong>
        {CONSEILS.map((c, i) => (
          <View key={c.titre} style={[styles.ligne, i > 0 && styles.sep]}>
            <View style={styles.rond}><Ionicons name={c.icone} size={20} color={colors.accentDark} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[type.headline, { fontSize: 15 }]}>{c.titre}</Text>
              <Text style={[type.body, { marginTop: 2 }]}>{c.texte}</Text>
            </View>
          </View>
        ))}
      </GlassCard>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: space.md, paddingVertical: space.md },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(30,37,51,0.08)' },
  rond: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1.5, borderColor: '#FFFFFF' },
});
