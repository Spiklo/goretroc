import { View } from 'react-native';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GradientButton } from '@/components/Glass';
import { ListeRecherche } from '@/components/ListeRecherche';
import type { Filtres } from '@/data/annonces';
import { space } from '@/theme';

const DONS: Filtres = { type: 'Don' };

/** Dons gratuits : tous les objets à donner, comme dans Échangeo. */
export default function DonsGratuits() {
  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="À DONNER, TOUT SIMPLEMENT" titre="Dons gratuits" />
      <View style={{ marginBottom: space.xl }}>
        <GradientButton label="Proposer un don gratuit" onPress={() => router.push({ pathname: '/deposer', params: { type: 'Don' } })} />
      </View>
      <ListeRecherche filtres={DONS} vide={{ titre: 'Aucun don pour le moment', texte: 'Propose le premier : quelqu’un près de chez toi en a sûrement besoin.' }} />
    </Ecran>
  );
}
