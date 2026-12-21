import { useCallback, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GradientButton } from '@/components/Glass';
import { GrilleAnnonces } from '@/components/AnnonceCard';
import { Annonce, annoncesParIds } from '@/data/annonces';
import { useFavoris } from '@/state/favoris';
import { useSession } from '@/state/session';
import { useBlocages } from '@/state/blocages';
import { colors } from '@/theme';

export default function Favoris() {
  const { profil } = useSession();
  const { ids } = useFavoris();
  const { bloques } = useBlocages();
  const [annonces, setAnnonces] = useState<Annonce[] | null>(null);

  useFocusEffect(useCallback(() => {
    annoncesParIds(ids).then(setAnnonces).catch(() => setAnnonces([]));
  }, [ids]));

  const liste = (annonces ?? []).filter((a) => ids.includes(a.id) && !bloques.includes(a.user_id));

  return (
    <Ecran>
      <EnTete surtitre="VOS COUPS DE CŒUR" titre="Favoris" />
      {!profil ? (
        <Prochainement icone="heart-outline" titre="Tes favoris" texte="Connecte-toi pour retrouver tes annonces préférées sur tous tes appareils.">
          <GradientButton label="Commencer" onPress={() => router.push('/connexion')} />
        </Prochainement>
      ) : annonces === null ? (
        <ActivityIndicator color={colors.accent} />
      ) : liste.length === 0 ? (
        <Prochainement icone="heart-outline" titre="Aucun favori" texte="Touche le cœur d’une annonce pour la retrouver ici." />
      ) : (
        <GrilleAnnonces annonces={liste} />
      )}
    </Ecran>
  );
}
