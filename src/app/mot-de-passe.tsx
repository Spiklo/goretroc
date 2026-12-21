import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassButton, GlassCard, GradientButton } from '@/components/Glass';
import { Champ, Erreur } from '@/components/Formulaire';
import { messageErreur, supabase } from '@/lib/supabase';
import { colors, space, type } from '@/theme';

/** Lit les jetons du lien « mot de passe oublié » (…#access_token=…&refresh_token=…&type=recovery). */
function jetons(url: string | null) {
  if (!url) return null;
  const i = url.indexOf('#');
  if (i < 0) return null;
  const p = new URLSearchParams(url.slice(i + 1));
  const access = p.get('access_token');
  const refresh = p.get('refresh_token');
  if (p.get('error_description')) return { erreur: p.get('error_description') as string };
  return access && refresh ? { access, refresh } : null;
}

export default function NouveauMotDePasse() {
  const url = Linking.useURL();
  const [pret, setPret] = useState(false);
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [fait, setFait] = useState(false);

  useEffect(() => {
    (async () => {
      const t = jetons(url ?? (await Linking.getInitialURL()));
      if (t && 'erreur' in t) { setErreur('Le lien a expiré ou a déjà servi. Redemande un lien depuis « Mot de passe oublié ».'); setPret(true); return; }
      if (t) {
        const { error } = await supabase.auth.setSession({ access_token: t.access, refresh_token: t.refresh });
        if (error) setErreur(messageErreur(error));
      } else {
        const { data } = await supabase.auth.getSession();
        if (!data.session) setErreur('Ouvre cette page depuis le lien reçu par e-mail.');
      }
      setPret(true);
    })();
  }, [url]);

  async function valider() {
    setErreur('');
    if (motDePasse.length < 8) return setErreur('Le mot de passe doit contenir au moins 8 caractères.');
    if (motDePasse !== confirmation) return setErreur('Les deux mots de passe ne sont pas identiques.');
    setEnvoi(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: motDePasse });
      if (error) throw error;
      setFait(true);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran>
        <View style={{ height: space.xxl }} />
        <EnTete surtitre="SÉCURITÉ" titre="Nouveau mot de passe" />
        <GlassCard strong>
          {!pret ? <ActivityIndicator color={colors.accent} /> : fait ? (
            <>
              <Text style={[type.body, { marginBottom: space.lg }]}>Ton mot de passe a été changé. Tu es connecté(e).</Text>
              <GradientButton label="Continuer" onPress={() => router.replace('/')} />
            </>
          ) : (
            <>
              <Champ label="Nouveau mot de passe" motDePasse value={motDePasse} onChangeText={setMotDePasse}
                placeholder="8 caractères minimum" autoComplete="new-password" textContentType="newPassword" />
              <Champ label="Confirme le mot de passe" motDePasse value={confirmation} onChangeText={setConfirmation}
                placeholder="Le même, une seconde fois" autoComplete="new-password" textContentType="newPassword" />
              <Erreur texte={erreur} />
              <View style={{ gap: space.md, marginTop: space.sm }}>
                {envoi ? <ActivityIndicator color={colors.accent} /> : <GradientButton label="Enregistrer" onPress={valider} />}
                <GlassButton label="Annuler" onPress={() => router.replace('/')} />
              </View>
            </>
          )}
        </GlassCard>
      </Ecran>
    </KeyboardAvoidingView>
  );
}
