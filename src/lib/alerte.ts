import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Comme Alert.alert, mais qui fonctionne aussi dans un navigateur
 * (dans Safari, Alert.alert de React Native ne s'affiche pas).
 */
export function alerte(titre: string, message?: string, boutons?: AlertButton[]) {
  if (Platform.OS !== 'web') { Alert.alert(titre, message, boutons); return; }
  const texte = message ? `${titre}\n\n${message}` : titre;
  const actions = (boutons ?? []).filter((b) => b.style !== 'cancel');
  if (actions.length === 0) { window.alert(texte); boutons?.[0]?.onPress?.(); return; }
  if (actions.length === 1) { if (window.confirm(texte)) actions[0].onPress?.(); return; }
  const liste = actions.map((b, i) => `${i + 1}. ${b.text}`).join('\n');
  const choix = window.prompt(`${texte}\n\n${liste}\n\nTape le numéro de ton choix :`);
  const n = Number(choix);
  if (n >= 1 && n <= actions.length) actions[n - 1].onPress?.();
}
