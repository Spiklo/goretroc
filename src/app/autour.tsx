import { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { Champ, Erreur } from '@/components/Formulaire';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { ListeRecherche } from '@/components/ListeRecherche';
import { Puce } from '@/components/Puce';
import { creerAlerte } from '@/data/alertes';
import { Filtres, maPosition } from '@/data/annonces';
import { alerte } from '@/lib/alerte';
import { RAYONS } from '@/lib/rayons';
import { messageErreur } from '@/lib/supabase';
import { Lieu, trouverCommune } from '@/lib/villes';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

const REFUS = Platform.OS === 'web'
  ? 'Safari doit pouvoir utiliser ta position : touche « Autoriser » quand il le demande. Tu peux aussi écrire ta ville.'
  : 'Autorise la localisation dans Réglages, ou écris simplement ta ville.';

/** Autour de moi : par ville, code postal ou position, comme dans Échangeo. */
export default function AutourDeMoi() {
  const { profil } = useSession();
  const [saisie, setSaisie] = useState('');
  const [lieu, setLieu] = useState<Lieu | null>(null);
  const [rayon, setRayon] = useState(10);
  const [occupe, setOccupe] = useState(false);
  const [creation, setCreation] = useState(false);
  const [erreur, setErreur] = useState('');
  const filtres = useMemo<Filtres | null>(() => (lieu ? { position: { lat: lieu.lat, lng: lieu.lng }, rayonKm: rayon } : null), [lieu, rayon]);

  async function chercher(trouver: () => Promise<Lieu | null>, siRien: string) {
    if (occupe) return;
    setOccupe(true);
    setErreur('');
    try {
      const l = await trouver();
      setLieu(l);
      if (!l) setErreur(siRien);
    } catch (e) { setLieu(null); setErreur(messageErreur(e)); }
    finally { setOccupe(false); }
  }
  const parVille = () => chercher(() => trouverCommune(saisie), 'Ville introuvable. Vérifie l’orthographe ou écris le code postal.');
  const parPosition = () => chercher(async () => { const p = await maPosition(); return p ? { ...p, nom: 'Ta position' } : null; }, REFUS);

  async function nouvelleAlerte() {
    if (!profil) { router.push('/connexion'); return; }
    if (!lieu || creation) return;
    setCreation(true);
    try {
      const label = await creerAlerte({ q: '', categorie: null, type: null, position: { lat: lieu.lat, lng: lieu.lng }, rayonKm: rayon });
      alerte('Alerte créée', `Tu verras les nouvelles annonces « ${label} » dans Mes alertes.`);
    } catch (e) { alerte('Alerte impossible', messageErreur(e)); }
    finally { setCreation(false); }
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="À DEUX PAS DE CHEZ TOI" titre="Autour de moi" />
      <GlassCard style={{ marginBottom: space.xl }}>
        <Champ label="Ta ville ou ton code postal" value={saisie} onChangeText={setSaisie} placeholder="Ex. : Lyon ou 69003"
          maxLength={100} returnKeyType="search" onSubmitEditing={parVille} accessibilityLabel="Ta ville ou ton code postal" />
        <Text style={styles.label}>Rayon</Text>
        <View style={styles.rayons}>
          {RAYONS.map((k) => <Puce key={k} actif={rayon === k} label={`${k} km`} onPress={() => setRayon(k)} />)}
        </View>
        <Erreur texte={erreur} />
        <View style={{ gap: space.md }}>
          <GradientButton label={occupe ? 'Recherche en cours…' : 'Rechercher'} onPress={parVille} />
          <GlassButton label="Utiliser ma position" onPress={parPosition} />
        </View>
        {occupe ? <ActivityIndicator color={colors.accent} style={{ marginTop: space.md }} /> : null}
      </GlassCard>
      {filtres && lieu ? (
        <>
          <Text style={[type.title, { marginBottom: space.md }]}>{lieu.nom}, à moins de {rayon} km</Text>
          <ListeRecherche filtres={filtres} vide={{ titre: 'Aucune annonce dans ce rayon', texte: 'Essaie un rayon plus grand, ou crée une alerte pour être au courant.' }} />
          <View style={{ marginTop: space.md }}>
            <GlassButton label={creation ? 'Création…' : 'Créer une alerte pour cette zone'} onPress={nouvelleAlerte} />
          </View>
        </>
      ) : null}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.textSoft, marginBottom: 6, marginLeft: 4 },
  rayons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
});
