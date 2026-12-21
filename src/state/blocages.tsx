import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useSession } from './session';

type BlocagesCtx = {
  bloques: string[];
  bloquer: (membreId: string) => Promise<void>;
  toutDebloquer: () => Promise<void>;
};
const Ctx = createContext<BlocagesCtx | null>(null);

/** Membres bloqués : leurs annonces et messages disparaissent immédiatement. */
export function BlocagesProvider({ children }: { children: ReactNode }) {
  const { profil } = useSession();
  const uid = profil?.id;
  const [bloques, setBloques] = useState<string[]>([]);

  useEffect(() => {
    if (!uid) { setBloques([]); return; }
    supabase.from('gt_user_blocks').select('blocked_id').eq('blocker_id', uid)
      .then(({ data }) => setBloques((data ?? []).map((b) => b.blocked_id as string)));
  }, [uid]);

  const bloquer = useCallback(async (membreId: string) => {
    if (!uid || membreId === uid) return;
    const { error } = await supabase.from('gt_user_blocks').insert({ blocker_id: uid, blocked_id: membreId });
    if (error && error.code !== '23505') throw error; // 23505 : déjà bloqué
    setBloques((b) => (b.includes(membreId) ? b : [...b, membreId]));
  }, [uid]);

  const toutDebloquer = useCallback(async () => {
    if (!uid) return;
    const { error } = await supabase.from('gt_user_blocks').delete().eq('blocker_id', uid);
    if (error) throw error;
    setBloques([]);
  }, [uid]);

  const value = useMemo(() => ({ bloques, bloquer, toutDebloquer }), [bloques, bloquer, toutDebloquer]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBlocages() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBlocages doit être utilisé dans BlocagesProvider');
  return v;
}
