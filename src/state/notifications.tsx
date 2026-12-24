import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { compterNonLues } from '@/data/notifications';
import { useSession } from './session';

type NotificationsCtx = {
  nonLues: number;
  messagesNonLus: number;
  recompter: () => Promise<void>;
};
const Ctx = createContext<NotificationsCtx | null>(null);
const VIDE = { total: 0, messages: 0 };

/** Nombre de notifications non lues : vérifié toutes les 30 secondes et au retour dans l'app. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { profil, doitAccepter } = useSession();
  const uid = doitAccepter ? undefined : profil?.id;
  const [nb, setNb] = useState(VIDE);
  const demande = useRef(0);

  const recompter = useCallback(async () => {
    const n = ++demande.current;
    if (!uid) { setNb(VIDE); return; }
    try {
      const lu = await compterNonLues();
      if (n === demande.current) setNb((a) => (a.total === lu.total && a.messages === lu.messages ? a : lu));
    } catch { /* réseau : on réessaie au prochain tour */ }
  }, [uid]);

  useEffect(() => {
    recompter();
    if (!uid) return;
    const t = setInterval(() => { if (AppState.currentState === 'active') recompter(); }, 30000);
    const sub = AppState.addEventListener('change', (etat) => { if (etat === 'active') recompter(); });
    return () => { clearInterval(t); sub.remove(); };
  }, [uid, recompter]);

  const value = useMemo(() => ({ nonLues: nb.total, messagesNonLus: nb.messages, recompter }), [nb, recompter]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNotifications() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNotifications doit être utilisé dans NotificationsProvider');
  return v;
}
