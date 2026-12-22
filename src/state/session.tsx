import { lireParrain } from '@/lib/parrainage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { PHOTO_BUCKET, Profil, supabase, TERMS_VERSION } from '@/lib/supabase';

type Inscription = {
  email: string;
  motDePasse: string;
  pseudo: string;
  typeCompte: 'particulier' | 'professionnel';
};

type SessionCtx = {
  chargement: boolean;
  session: Session | null;
  profil: Profil | null;
  /** connecté mais pas encore membre GORETROC (ex. compte venant d'Échangeo) */
  doitRejoindre: boolean;
  estAdmin: boolean;
  inscrire: (d: Inscription) => Promise<{ confirmationEmail: boolean }>;
  connecter: (email: string, motDePasse: string) => Promise<void>;
  rejoindre: (pseudo: string, typeCompte: 'particulier' | 'professionnel') => Promise<void>;
  deconnecter: () => Promise<void>;
  supprimerCompte: () => Promise<void>;
  rechargerProfil: () => Promise<void>;
};

const Ctx = createContext<SessionCtx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [chargement, setChargement] = useState(true);
  const [estAdmin, setEstAdmin] = useState(false);

  useEffect(() => {
    if (!profil) { setEstAdmin(false); return; }
    supabase.rpc('gt_suis_admin').then(({ data }) => setEstAdmin(data === true));
  }, [profil]);

  const chargerProfil = useCallback(async (uid: string | undefined) => {
    if (!uid) { setProfil(null); return; }
    const { data, error } = await supabase.from('gt_profiles').select('id, username, city, account_type, avatar_url, terms_version, terms_accepted_at, created_at').eq('id', uid).maybeSingle();
    if (error) throw error;
    setProfil((data as Profil) ?? null);
  }, []);

  useEffect(() => {
    let actif = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!actif) return;
      setSession(data.session);
      try { await chargerProfil(data.session?.user.id); } catch { /* hors ligne : on réessaiera */ }
      setChargement(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      chargerProfil(s?.user.id).catch(() => {});
    });
    return () => { actif = false; sub.subscription.unsubscribe(); };
  }, [chargerProfil]);

  const inscrire = useCallback(async ({ email, motDePasse, pseudo, typeCompte }: Inscription) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: motDePasse,
      options: { data: { app: 'goretroc', username: pseudo.trim(), account_type: typeCompte, terms_version: TERMS_VERSION, parrain: (await lireParrain()) ?? undefined } },
    });
    if (error) throw error;
    // Supabase renvoie un utilisateur sans identités si l'e-mail est déjà utilisé
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered');
    }
    return { confirmationEmail: !data.session };
  }, []);

  const connecter = useCallback(async (email: string, motDePasse: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: motDePasse });
    if (error) throw error;
  }, []);

  const rejoindre = useCallback(async (pseudo: string, typeCompte: 'particulier' | 'professionnel') => {
    const { data, error } = await supabase.rpc('gt_join', {
      p_username: pseudo.trim(), p_terms_version: TERMS_VERSION, p_account_type: typeCompte, p_parrain: await lireParrain(),
    });
    if (error) throw error;
    setProfil(data as Profil);
  }, []);

  const deconnecter = useCallback(async () => {
    await supabase.auth.signOut();
    setProfil(null);
  }, []);

  const supprimerCompte = useCallback(async () => {
    const uid = session?.user.id;
    if (!uid) throw new Error('Non connecté');
    // 1. effacer les photos de l'utilisateur (dossier = son identifiant)
    const { data: dossiers } = await supabase.storage.from(PHOTO_BUCKET).list(uid, { limit: 1000 });
    for (const d of dossiers ?? []) {
      const prefixe = `${uid}/${d.name}`;
      const { data: fichiers } = await supabase.storage.from(PHOTO_BUCKET).list(prefixe, { limit: 1000 });
      const chemins = (fichiers ?? []).map((f) => `${prefixe}/${f.name}`);
      if (chemins.length) await supabase.storage.from(PHOTO_BUCKET).remove(chemins);
      else await supabase.storage.from(PHOTO_BUCKET).remove([prefixe]);
    }
    // 2. effacer les données GORETROC (et le compte s'il ne sert pas à Échangeo)
    const { error } = await supabase.rpc('gt_delete_my_account');
    if (error) throw error;
    await supabase.auth.signOut();
    setProfil(null);
  }, [session]);

  const rechargerProfil = useCallback(() => chargerProfil(session?.user.id), [chargerProfil, session]);

  const value = useMemo(
    () => ({
      chargement, session, profil,
      doitRejoindre: !!session && !profil && !chargement,
      estAdmin,
      inscrire, connecter, rejoindre, deconnecter, supprimerCompte, rechargerProfil,
    }),
    [chargement, session, profil, estAdmin, inscrire, connecter, rejoindre, deconnecter, supprimerCompte, rechargerProfil],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession doit être utilisé dans SessionProvider');
  return v;
}
