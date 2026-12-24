import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { Case, Champ, Erreur } from '@/components/Formulaire';
import { GlassCard, GradientButton } from '@/components/Glass';
import { enregistrerReglages, lireReglages } from '@/data/notifications';
import { alerte } from '@/lib/alerte';
import { Reglages } from '@/lib/notifications';
import { messageErreur } from '@/lib/supabase';
import { trouverCommune } from '@/lib/villes';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

/** Ce que le membre veut recevoir, et la ville qu'il suit. */
export default function ReglagesNotifications() {
  const { profil } = useSession();
  const uid = profil?.id;
  const [reglages, setReglages] = useState<Reglages | null>(null);
  const [saisie, setSaisie] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    if (!uid) return;
    lireReglages(uid).then((r) => { setReglages(r); setSaisie(r.nomVille ?? ''); }).catch((e) => setErreur(messageErreur(e)));
  }, [uid]);

  async function enregistrer() {
    if (!uid || !reglages) return;
    setErreur(''); setEnvoi(true);
    try {
      const texte = reglages.ville ? saisie.trim() : ''; // sans notification de ville, on ne garde aucune ville
      let nomVille: string | null = null;
      if (texte && texte === reglages.nomVille) nomVille = texte;
      else if (texte) {
        const lieu = await trouverCommune(texte);
        if (!lieu) { setErreur('Cette ville est introuvable. Vérifie son nom, ou écris son code postal.'); return; }
        nomVille = lieu.nom;
      }
      await enregistrerReglages(uid, { ...reglages, nomVille });
      setReglages({ ...reglages, nomVille });
      setSaisie(nomVille ?? '');
      alerte('C’est enregistré', reglages.ville && nomVille ? `Tu verras les nouvelles annonces à ${nomVille} dans tes notifications.` : 'Tes choix sont pris en compte.');
    } catch (e) { setErreur(messageErreur(e)); }
    finally { setEnvoi(false); }
  }

  const option = (cle: 'messages' | 'favoris' | 'ville', titre: string, detail: string) => reglages ? (
    <Case coche={reglages[cle]} onPress={() => setReglages({ ...reglages, [cle]: !reglages[cle] })}>
      <Text style={type.headline}>{titre}</Text>
      <Text style={type.small}>{detail}</Text>
    </Case>
  ) : null;

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="À TOI DE CHOISIR" titre="Mes notifications" />
      <GlassCard>
        {!uid ? (
          <GradientButton label="Se connecter" onPress={() => router.push('/connexion')} />
        ) : !reglages ? (
          erreur ? <Erreur texte={erreur} /> : <ActivityIndicator color={colors.marqueFonce} />
        ) : (
          <>
            {option('messages', 'Messages reçus', 'Quand un membre t’écrit.')}
            {option('favoris', 'Annonces mises en favori', 'Quand une de tes annonces plaît à quelqu’un.')}
            {option('ville', 'Nouvelles annonces dans ma ville', 'Seulement si tu indiques une ville ci-dessous.')}
            {reglages.ville ? (
              <View style={{ marginTop: space.md }}>
                <Champ label="Ville suivie (facultatif)" value={saisie} onChangeText={setSaisie} placeholder="Nom ou code postal" maxLength={80} />
              </View>
            ) : null}
            <Erreur texte={erreur} />
            {envoi ? <ActivityIndicator color={colors.marqueFonce} /> : <GradientButton label="Enregistrer" onPress={enregistrer} />}
          </>
        )}
      </GlassCard>
      <Text style={[type.small, { textAlign: 'center', marginTop: space.lg }]}>
        Les notifications s’affichent dans l’app. Elles ne sonnent pas encore sur le téléphone. Elles sont gardées environ 90 jours.
      </Text>
    </Ecran>
  );
}
