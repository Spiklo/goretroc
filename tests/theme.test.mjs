import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colors } from '../src/theme.ts';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// 4,5 : contraste minimum d'un texte normal (WCAG, règles d'accessibilité du web, niveau AA)
test('les textes restent lisibles sur leur fond', () => {
  const paires = [
    ...['text', 'textSoft', 'textMuted', 'marqueFonce', 'danger'].flatMap((t) => ['fond', 'carte'].map((f) => [t, f])),
    ['text', 'marquePale'], ['textSoft', 'marquePale'], ['textMuted', 'marquePale'], ['marqueFonce', 'marquePale'],
    ['surMarque', 'marque'], ['surHero', 'hero'], ['surHeroBouton', 'heroBouton'],
    ['surAvatar', 'avatar'], ['white', 'nuit'], ['white', 'danger'], ['surNuit', 'nuit'], ['white', 'accent'],
  ];
  for (const [texte, fond] of paires) {
    const c = contraste(colors[texte], colors[fond]);
    assert.ok(c >= 4.5, `${texte} sur ${fond} : ${c.toFixed(2)}`);
  }
});
