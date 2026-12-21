import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { Pressable } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Ecran, EnTete } from '@/components/Ecran';
import { GlassCard, GradientButton } from '@/components/Glass';
import { Case, Champ, Erreur, Segment } from '@/components/Formulaire';
import { messageErreur } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, space, type } from '@/theme';

type Mode = 'inscription' | 'connexion';
type TypeCompte = 'particulier' | 'professionnel';
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Connexion() {
  const { inscrire, connecter, rejoindre, doitRejoindre, session } = useSession();
  const [mode, setMode] = useState<Mode>('inscription');
  const [pseudo, setPseudo] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [typeCompte, setTypeCompte] = useState<TypeCompte>('particulier');
  const [cgu, setCgu] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [info, setInfo] = useState('');

  async function oublie() {
    setErreur(''); setInfo('');
    if (!EMAIL_OK.test(email.trim())) return setErreur('Écris d’abord ton adresse e-mail ci-dessus.');
    setEnvoi(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('mot-de-passe') });
      if (error) throw error;
      setInfo('Si un compte existe avec cet e-mail, tu vas recevoir un lien pour choisir un nouveau mot de passe. Ouvre-le sur ce téléphone.');
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  // Compte déjà connecté (ex. membre Échangeo) mais pas encore membre GORETROC
  const modeRejoindre = !!session && doitRejoindre;

  async function valider() {
    setErreur(''); setInfo('');
    if (modeRejoindre || mode === 'inscription') {
      if (pseudo.trim().length < 2) return setErreur('Choisis un pseudo d’au moins 2 caractères.');
      if (!cgu) return setErreur('Tu dois avoir 18 ans ou plus et accepter les conditions générales.');
    }
    if (!modeRejoindre) {
      if (!EMAIL_OK.test(email.trim())) return setErreur('Adresse e-mail invalide.');
      if (motDePasse.length < 8) return setErreur('Le mot de passe doit contenir au moins 8 caractères.');
    }
    setEnvoi(true);
    try {
      if (modeRejoindre) {
        await rejoindre(pseudo, typeCompte);
        router.back();
      } else if (mode === 'inscription') {
        const { confirmationEmail } = await inscrire({ email, motDePasse, pseudo, typeCompte });
        if (confirmationEmail) {
          setMode('connexion'); setMotDePasse('');
          setInfo('Compte créé. Ouvre l’e-mail de confirmation que tu viens de recevoir, puis connecte-toi ici.');
        } else {
          router.back();
        }
      } else {
        await connecter(email, motDePasse);
        router.back();
      }
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  const blocCgu = (
    <Case coche={cgu} onPress={() => setCgu((v) => !v)}>
      <Text style={type.body}>
        J’ai 18 ans ou plus et j’accepte les{' '}
        <Link href="/cgu" style={{ color: colors.text, fontWeight: '700', textDecorationLine: 'underline' }}>conditions générales</Link>
        {' '}et la{' '}
        <Link href="/confidentialite" style={{ color: colors.text, fontWeight: '700', textDecorationLine: 'underline' }}>politique de confidentialité</Link>.
      </Text>
    </Case>
  );

  const typeCompteChoix = (
    <>
      <Text style={[type.small, { marginBottom: 6, marginLeft: 4, fontWeight: '600' }]}>Type de compte</Text>
      <Segment<TypeCompte>
        options={[{ cle: 'particulier', label: 'Particulier' }, { cle: 'professionnel', label: 'Professionnel' }]}
        valeur={typeCompte}
        onChange={setTypeCompte}
      />
    </>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ecran>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10}
          accessibilityRole="button" accessibilityLabel="Fermer"
          style={{ alignSelf: 'flex-end', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1.5, borderColor: '#FFFFFF', marginBottom: space.sm }}>
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        {modeRejoindre ? (
          <>
            <EnTete surtitre="BIENVENUE" titre="Rejoindre GORETROC" />
            <GlassCard strong>
              <Text style={[type.body, { marginBottom: space.lg }]}>
                Ton compte existe déjà (par exemple sur Échangeo). Choisis ton pseudo GORETROC et accepte les conditions pour continuer.
              </Text>
              <Champ label="Pseudo" value={pseudo} onChangeText={setPseudo} placeholder="Ex. : Camille93" autoCapitalize="none" maxLength={30} />
              {typeCompteChoix}
              {blocCgu}
              <Erreur texte={erreur} />
              <View style={{ marginTop: space.md }}>
                {envoi ? <ActivityIndicator color={colors.accent} /> : <GradientButton label="Rejoindre GORETROC" onPress={valider} />}
              </View>
            </GlassCard>
          </>
        ) : (
          <>
            <EnTete surtitre="ESPACE MEMBRE" titre={mode === 'inscription' ? 'Créer mon compte' : 'Se connecter'} />
            <Segment<Mode>
              options={[{ cle: 'inscription', label: 'Inscription' }, { cle: 'connexion', label: 'Connexion' }]}
              valeur={mode}
              onChange={(m) => { setMode(m); setErreur(''); setInfo(''); }}
            />
            <GlassCard strong>
              {info ? <Text style={[type.body, { color: colors.text, marginBottom: space.md }]}>{info}</Text> : null}
              {mode === 'inscription' ? (
                <Champ label="Pseudo" value={pseudo} onChangeText={setPseudo} placeholder="Ex. : Camille93"
                  autoCapitalize="none" autoComplete="username-new" textContentType="nickname" maxLength={30} />
              ) : null}
              <Champ label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="vous@exemple.fr"
                keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
              <Champ label="Mot de passe" motDePasse value={motDePasse} onChangeText={setMotDePasse}
                placeholder="8 caractères minimum"
                autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'}
                textContentType={mode === 'inscription' ? 'newPassword' : 'password'} />
              {mode === 'inscription' ? (<>{typeCompteChoix}{blocCgu}</>) : (
                <Pressable onPress={oublie} hitSlop={8} style={{ alignSelf: 'flex-end', marginBottom: space.sm }} accessibilityRole="button">
                  <Text style={{ color: colors.text, fontWeight: '700', textDecorationLine: 'underline' }}>Mot de passe oublié ?</Text>
                </Pressable>
              )}
              <Erreur texte={erreur} />
              <View style={{ marginTop: space.md }}>
                {envoi ? (
                  <ActivityIndicator color={colors.accent} />
                ) : (
                  <GradientButton label={mode === 'inscription' ? 'Créer mon compte' : 'Se connecter'} onPress={valider} />
                )}
              </View>
            </GlassCard>
            <Text style={[type.small, { textAlign: 'center', marginTop: space.lg }]}>
              Ton e-mail sert uniquement à te connecter. Il n’est jamais affiché aux autres membres.
            </Text>
          </>
        )}
      </Ecran>
    </KeyboardAvoidingView>
  );
}
