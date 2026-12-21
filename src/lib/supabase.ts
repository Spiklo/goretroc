import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Projet Supabase partagé avec Échangeo (tables GORETROC préfixées « gt_»).
// La clé « publishable » est faite pour être dans l'app :
// la sécurité est assurée par les règles RLS côté base de données.
const SUPABASE_URL = 'https://yyxhxwtreuqegoohfywz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kAJXsvP0Ah4gqqGS_qqrdg_u8BbhEsA';

export const PHOTO_BUCKET = 'goretroc-photos';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Version des CGU acceptées. À changer à chaque modification des conditions. */
export const TERMS_VERSION = '2026-12-21';

export type Profil = {
  id: string;
  username: string;
  city: string | null;
  account_type: 'particulier' | 'professionnel';
  avatar_url: string | null;
  terms_version: string;
  terms_accepted_at: string;
  created_at: string;
};

/** Traduit les erreurs Supabase les plus courantes en français simple. */
export function messageErreur(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/Email not confirmed/i.test(m)) return "Ton e-mail n'est pas encore confirmé : ouvre le lien reçu par e-mail.";
  if (/User already registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail : utilise « Se connecter ».';
  if (/Password should be at least/i.test(m)) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (/rate limit/i.test(m)) return 'Trop de tentatives. Réessaie dans quelques minutes.';
  if (/Network request failed|fetch/i.test(m)) return 'Pas de connexion Internet. Vérifie ton réseau.';
  if (/conditions générales/i.test(m)) return 'Tu dois accepter les conditions générales.';
  return m;
}
