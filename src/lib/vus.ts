import AsyncStorage from '@react-native-async-storage/async-storage';

const CLE = 'gt_vus_recemment';
const MAX = 20;

/** Annonces vues récemment, gardées sur l'appareil seulement (rien n'est envoyé au serveur). */
export async function lireVus(): Promise<string[]> {
  try { const v = JSON.parse((await AsyncStorage.getItem(CLE)) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; }
  catch { return []; }
}

export async function ajouterVu(id: string) {
  const liste = [id, ...(await lireVus()).filter((x) => x !== id)].slice(0, MAX);
  try { await AsyncStorage.setItem(CLE, JSON.stringify(liste)); } catch { /* stockage indisponible */ }
}
