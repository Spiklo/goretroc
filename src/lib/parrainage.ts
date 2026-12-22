import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { LIEN_SITE } from './partage';

const CLE = 'gt_parrain';

/** Sur le site, retient le pseudo du parrain venu dans le lien (…/?parrain=pseudo). */
export async function retenirParrainDepuisLien() {
  if (Platform.OS !== 'web') return;
  try {
    const p = new URLSearchParams((globalThis as { location?: { search: string } }).location?.search ?? '').get('parrain');
    if (p && /^[\p{L}\p{N}_.\- ]{2,30}$/u.test(p)) await AsyncStorage.setItem(CLE, p.trim());
  } catch { /* sans gravité */ }
}

export async function lireParrain(): Promise<string | null> {
  try { return await AsyncStorage.getItem(CLE); } catch { return null; }
}

export const lienParrainage = (pseudo: string) => `${LIEN_SITE}/?parrain=${encodeURIComponent(pseudo)}`;
