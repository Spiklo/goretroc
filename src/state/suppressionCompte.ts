import { useCallback, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { messageErreur } from '@/lib/supabase';
import { useSession } from './session';

/** Demande de confirmation puis suppression du compte (Profil et écran de nouvel accord). */
export function useSuppressionCompte() {
  const { supprimerCompte } = useSession();
  const [suppression, setSuppression] = useState(false);

  const demanderSuppression = useCallback(() => {
    alerte(
      'Supprimer mon compte',
      'Tes annonces, photos, favoris et messages GORETROC seront effacés définitivement. Cette action ne peut pas être annulée.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer', style: 'destructive',
          onPress: async () => {
            setSuppression(true);
            try { await supprimerCompte(); alerte('Compte supprimé', 'Ton compte GORETROC a été supprimé.'); }
            catch (e) { alerte('Suppression impossible', messageErreur(e)); }
            finally { setSuppression(false); }
          },
        },
      ],
    );
  }, [supprimerCompte]);

  return { suppression, demanderSuppression };
}
