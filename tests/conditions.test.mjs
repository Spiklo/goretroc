// Lancer : npm test (Node 22.18 ou plus récent, aucune installation de plus)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { conditionsAJour } from '../src/lib/conditions.ts';
import { CGU, CONFIDENTIALITE, TERMS_VERSION } from '../src/data/legal.ts';

test('membre à jour : pas de nouvel accord', () => {
  assert.equal(conditionsAJour(TERMS_VERSION, TERMS_VERSION), true);
});

test('membre avec une ancienne version : nouvel accord demandé', () => {
  assert.equal(conditionsAJour('2026-12-21', TERMS_VERSION), false);
  assert.equal(conditionsAJour('2025-12-31', '2026-01-01'), false);
});

test('accord plus récent que cette app (autre appareil à jour) : accepté', () => {
  assert.equal(conditionsAJour('2027-01-01', '2026-12-22'), true);
});

test('version absente ou illisible : nouvel accord demandé', () => {
  for (const v of [null, undefined, '', 'v2', '9999']) assert.equal(conditionsAJour(v, TERMS_VERSION), false);
});

// Empreinte des textes légaux : empêche de changer un texte en oubliant TERMS_VERSION.
const EMPREINTE = 'a595dcabe2b94bf5';
test('texte légal modifié : TERMS_VERSION a été reconsidérée', () => {
  assert.match(TERMS_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  const actuelle = createHash('sha256').update(JSON.stringify([CGU, CONFIDENTIALITE])).digest('hex').slice(0, 16);
  assert.equal(actuelle, EMPREINTE,
    `Un texte légal a changé. Changement important : avancer TERMS_VERSION et réécrire CHANGEMENTS dans src/data/legal.ts. ` +
    `Simple correction : garder la version. Dans les deux cas, mettre EMPREINTE à '${actuelle}' dans ce fichier.`);
});
