import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard } from '@/components/Glass';
import { FormulaireAnnonce } from '@/components/FormulaireAnnonce';
import { Annonce, lireAnnonce, modifierAnnonce } from '@/data/annonces';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

export default function Modifier() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profil } = useSession();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (id) lireAnnonce(id).then(setAnnonce).catch((e) => setErreur(messageErreur(e)));
  }, [id]);

  if (!annonce || !profil) {
    return (
      <Ecran>
        <View style={{ height: 80 }} />
        {erreur ? <GlassCard><Text style={[type.body, { textAlign: 'center' }]}>{erreur}</Text></GlassCard>
          : <ActivityIndicator color={colors.accent} />}
      </Ecran>
    );
  }
  if (annonce.user_id !== profil.id) {
    return <Ecran><View style={{ height: 80 }} /><GlassCard><Text style={[type.body, { textAlign: 'center' }]}>Tu ne peux modifier que tes propres annonces.</Text></GlassCard></Ecran>;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran>
        <View style={{ height: space.xxl }} />
        <EnTete surtitre="MON ANNONCE" titre="Modifier l’annonce" />
        <FormulaireAnnonce
          initial={{
            titre: annonce.titre, description: annonce.description, categorie: annonce.categorie, type: annonce.type,
            recherche: annonce.recherche ?? '', ville: annonce.ville, codePostal: annonce.codePostal ?? '', etat: annonce.etat,
          }}
          photosExistantes={annonce.photos}
          libelle="Enregistrer les modifications"
          onValider={async (r) => {
            await modifierAnnonce(profil.id, annonce.id, r, r.gardees, r.retirees, r.nouvelles);
            router.back();
          }}
        />
      </Ecran>
    </KeyboardAvoidingView>
  );
}
