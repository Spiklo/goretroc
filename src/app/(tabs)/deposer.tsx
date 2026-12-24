import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GradientButton } from '@/components/Glass';
import { FormulaireAnnonce, ValeursAnnonce } from '@/components/FormulaireAnnonce';
import { publierAnnonce } from '@/data/annonces';
import { typeDepuisParametre } from '@/lib/redaction';
import { useSession } from '@/state/session';

const VIDE: ValeursAnnonce = { titre: '', description: '', categorie: 'Maison', type: 'Echange', recherche: '', ville: '', codePostal: '', etat: null };

export default function Deposer() {
  const { profil, session, doitRejoindre } = useSession();
  const [cle, setCle] = useState(0); // remet le formulaire à zéro après publication
  // pré-remplissage depuis « Aide à la rédaction »
  const p = useLocalSearchParams<{ titre?: string; description?: string; type?: string }>();

  if (!profil) {
    return (
      <Ecran>
        <EnTete surtitre="FAITES CIRCULER" titre="Déposer une annonce" />
        <Prochainement icone="add-circle-outline"
          titre={session && doitRejoindre ? 'Encore une étape' : 'Connecte-toi pour publier'}
          texte="Publier une annonce est gratuit. Il faut seulement un compte GORETROC.">
          <GradientButton label="Commencer" onPress={() => router.push('/connexion')} />
        </Prochainement>
      </Ecran>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran>
        <EnTete surtitre="FAITES CIRCULER" titre="Déposer une annonce" />
        <FormulaireAnnonce
          key={`${cle}-${p.type ?? ''}-${p.titre ?? ''}`}
          initial={{
            ...VIDE, ville: profil.city ?? '',
            titre: p.titre ?? '', description: p.description ?? '',
            type: typeDepuisParametre(p.type),
          }}
          libelle="Publier l’annonce"
          onValider={async (r) => {
            const id = await publierAnnonce(profil.id, { ...r, photos: r.nouvelles });
            setCle((k) => k + 1);
            router.setParams({ titre: undefined, description: undefined, type: undefined });
            router.push({ pathname: '/annonce/[id]', params: { id } });
          }}
        />
      </Ecran>
    </KeyboardAvoidingView>
  );
}
