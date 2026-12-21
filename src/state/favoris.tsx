import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useSession } from './session';

type FavorisCtx = { ids: string[]; estFavori: (id: string) => boolean; basculer: (id: string) => void };
const Ctx = createContext<FavorisCtx | null>(null);

/** Favoris enregistrés sur le compte (table gt_favorites). */
export function FavorisProvider({ children }: { children: ReactNode }) {
  const { profil } = useSession();
  const uid = profil?.id;
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    if (!uid) { setIds([]); return; }
    supabase.from('gt_favorites').select('ad_id').eq('user_id', uid)
      .then(({ data }) => setIds((data ?? []).map((f) => f.ad_id as string)));
  }, [uid]);

  const estFavori = useCallback((id: string) => ids.includes(id), [ids]);

  const basculer = useCallback((id: string) => {
    if (!uid) {
      Alert.alert('Favoris', 'Connecte-toi pour enregistrer tes annonces préférées.', [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Me connecter', onPress: () => router.push('/connexion') },
      ]);
      return;
    }
    const deja = ids.includes(id);
    setIds((prev) => (deja ? prev.filter((x) => x !== id) : [...prev, id])); // affichage immédiat
    const req = deja
      ? supabase.from('gt_favorites').delete().eq('user_id', uid).eq('ad_id', id)
      : supabase.from('gt_favorites').insert({ user_id: uid, ad_id: id });
    req.then(({ error }) => {
      if (error) {
        setIds((prev) => (deja ? [...prev, id] : prev.filter((x) => x !== id))); // on annule
        Alert.alert('Favoris', "L'enregistrement a échoué. Vérifie ta connexion.");
      }
    });
  }, [uid, ids]);

  const value = useMemo(() => ({ ids, estFavori, basculer }), [ids, estFavori, basculer]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFavoris() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFavoris doit être utilisé dans FavorisProvider');
  return v;
}
