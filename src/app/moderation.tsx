import { useCallback, useState } from 'react';
import { alerte } from '@/lib/alerte';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ecran, EnTete, Prochainement } from '@/components/Ecran';
import { GlassCard } from '@/components/Glass';
import { quand } from '@/data/annonces';
import { messageErreur, supabase } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, radius, space, type } from '@/theme';

type Signalement = {
  id: string; cree_le: string; motif: string; details: string | null; statut: string;
  annonce_id: string | null; annonce_titre: string | null; annonce_statut: string | null;
  membre_id: string | null; membre_nom: string | null; auteur_nom: string | null; nb_signalements: number;
};

type Action = 'masquer' | 'supprimer' | 'retablir' | 'classer';
const ACTIONS: { cle: Action; label: string; danger?: boolean; besoinAnnonce?: boolean }[] = [
  { cle: 'masquer', label: 'Masquer', besoinAnnonce: true },
  { cle: 'supprimer', label: 'Supprimer', danger: true, besoinAnnonce: true },
  { cle: 'retablir', label: 'Rétablir', besoinAnnonce: true },
  { cle: 'classer', label: 'Classer' },
];

export default function Moderation() {
  const { estAdmin } = useSession();
  const [liste, setListe] = useState<Signalement[] | null>(null);
  const [encours, setEncours] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('gt_admin_signalements');
    if (error) { alerte('Modération', messageErreur(error)); setListe([]); return; }
    setListe((data ?? []) as Signalement[]);
  }, []);

  useFocusEffect(useCallback(() => { if (estAdmin) charger(); }, [estAdmin, charger]));

  async function decider(s: Signalement, a: Action) {
    setEncours(s.id);
    const { error } = await supabase.rpc('gt_admin_decider', { p_signalement: s.id, p_action: a });
    setEncours(null);
    if (error) alerte('Action impossible', messageErreur(error));
    else charger();
  }

  if (!estAdmin) {
    return <Ecran><View style={{ height: 80 }} /><Prochainement icone="lock-closed-outline" titre="Accès réservé" texte="Cet espace est réservé à la modération." /></Ecran>;
  }

  return (
    <Ecran>
      <View style={{ height: space.xxl }} />
      <EnTete surtitre="MODÉRATION" titre="Signalements" />
      {liste === null ? <ActivityIndicator color={colors.accent} /> : liste.length === 0 ? (
        <Prochainement icone="checkmark-circle-outline" titre="Tout est traité" texte="Aucun signalement en attente." />
      ) : liste.map((s) => (
        <GlassCard key={s.id} strong style={{ marginBottom: space.md }}>
          <Text style={type.caption}>{quand(s.cree_le).toUpperCase()} · {s.nb_signalements > 1 ? `${s.nb_signalements} SIGNALEMENTS` : '1 SIGNALEMENT'}</Text>
          <Text style={[type.headline, { marginTop: 4 }]}>{s.motif}</Text>
          {s.details ? <Text style={[type.body, { marginTop: 4 }]}>« {s.details} »</Text> : null}
          <View style={styles.infos}>
            {s.annonce_id ? (
              <Pressable onPress={() => router.push({ pathname: '/annonce/[id]', params: { id: s.annonce_id! } })} accessibilityRole="link">
                <Text style={styles.lien}>Annonce : {s.annonce_titre ?? 'supprimée'} ({s.annonce_statut === 'active' ? 'en ligne' : s.annonce_statut === 'paused' ? 'masquée' : 'retirée'})</Text>
              </Pressable>
            ) : null}
            <Text style={type.small}>Membre visé : {s.membre_nom ?? 'inconnu'} · Signalé par : {s.auteur_nom ?? 'membre supprimé'}</Text>
          </View>
          {encours === s.id ? <ActivityIndicator color={colors.accent} /> : (
            <View style={styles.actions}>
              {ACTIONS.filter((a) => !a.besoinAnnonce || s.annonce_id).map((a) => (
                <Pressable key={a.cle} onPress={() => a.danger
                  ? alerte('Supprimer l’annonce ?', 'Elle sera retirée définitivement de GORETROC.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => decider(s, a.cle) }])
                  : decider(s, a.cle)}
                  style={[styles.action, a.danger && { borderColor: 'rgba(217,63,76,0.4)' }]} accessibilityRole="button">
                  <Text style={[styles.actionTexte, a.danger && { color: colors.danger }]}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </GlassCard>
      ))}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  infos: { marginTop: space.md, gap: 4 },
  lien: { fontSize: 14, fontWeight: '700', color: colors.text, textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  action: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  actionTexte: { fontSize: 14, fontWeight: '700', color: colors.text },
});
