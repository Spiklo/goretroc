import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { GlassButton, GlassCard } from './Glass';
import { GrilleAnnonces } from './AnnonceCard';
import { Annonce, distanceKm, Filtres, PAR_PAGE, rechercherAnnonces } from '@/data/annonces';
import { messageErreur } from '@/lib/supabase';
import { useBlocages } from '@/state/blocages';
import { colors, space, type } from '@/theme';

/** Résultats d'une recherche, page par page. « filtres » doit garder la même référence tant qu'il ne change pas. */
export function ListeRecherche({ filtres, vide }: { filtres: Filtres; vide: { titre: string; texte: string } }) {
  const { bloques } = useBlocages();
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [page, setPage] = useState(0);
  const [fin, setFin] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const demande = useRef(0);

  const charger = useCallback(async (p: number) => {
    const n = ++demande.current;
    setChargement(true);
    setErreur('');
    if (p === 0) setAnnonces([]);
    try {
      const res = await rechercherAnnonces(filtres, p);
      if (n !== demande.current) return; // une recherche plus récente est en cours
      setAnnonces((prev) => (p === 0 ? res : [...prev, ...res]));
      setPage(p);
      setFin(res.length < PAR_PAGE);
    } catch (e) {
      if (n === demande.current) setErreur(messageErreur(e));
    } finally {
      if (n === demande.current) setChargement(false);
    }
  }, [filtres]);
  useEffect(() => { charger(0); return () => { demande.current++; }; }, [charger]);

  const visibles = annonces.filter((a) => !bloques.includes(a.user_id));
  const centre = filtres.position;
  const distanceDe = centre ? (a: Annonce) => (a.lat != null && a.lng != null ? distanceKm(centre, { lat: a.lat, lng: a.lng }) : null) : undefined;

  return (
    <View>
      <GrilleAnnonces annonces={visibles} distanceDe={distanceDe} />
      {chargement ? <ActivityIndicator color={colors.accent} style={{ marginTop: space.lg }} /> : erreur ? (
        <GlassCard>
          <Text style={[type.headline, { textAlign: 'center' }]}>Impossible de charger les annonces</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: 4, marginBottom: space.lg }]}>{erreur}</Text>
          <GlassButton label="Réessayer" onPress={() => charger(annonces.length ? page + 1 : 0)} />
        </GlassCard>
      ) : !fin ? <GlassButton label="Voir plus d’annonces" onPress={() => charger(page + 1)} /> : visibles.length === 0 ? (
        <GlassCard>
          <Text style={[type.headline, { textAlign: 'center' }]}>{vide.titre}</Text>
          <Text style={[type.body, { textAlign: 'center', marginTop: 4 }]}>{vide.texte}</Text>
        </GlassCard>
      ) : null}
    </View>
  );
}
