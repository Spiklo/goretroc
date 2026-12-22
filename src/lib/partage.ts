import { Share } from 'react-native';
import { alerte } from './alerte';

/** Adresse publique du site (version de test sur GitHub Pages). */
export const LIEN_SITE = 'https://spiklo.github.io/goretroc/test';

/** Partage un texte : feuille de partage du téléphone, ou copie dans le presse-papiers sur ordinateur. */
export async function partagerTexte(texte: string) {
  try {
    const nav = (globalThis as { navigator?: { share?: (d: { text: string }) => Promise<void>; clipboard?: { writeText: (t: string) => Promise<void> } } }).navigator;
    if ((globalThis as { document?: unknown }).document && nav) {
      if (nav.share) { await nav.share({ text: texte }); return; }
      await nav.clipboard?.writeText(texte);
      alerte('Lien copié', 'Colle-le dans un SMS, sur WhatsApp ou dans ton groupe de quartier.');
      return;
    }
    await Share.share({ message: texte });
  } catch { /* partage annulé */ }
}
