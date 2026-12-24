import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lireCommune, trouverCommune } from '../src/lib/villes.ts';

const reponse = (score, city = 'Aubervilliers') => ({
  features: [{ geometry: { coordinates: [2.381234, 48.913456] }, properties: { city, label: city, score } }],
});

test('la commune trouvée est arrondie à environ 1 km', () => {
  assert.deepEqual(lireCommune(reponse(0.95)), { nom: 'Aubervilliers', lat: 48.91, lng: 2.38 });
});

test('une réponse vide, abîmée ou trop éloignée de la saisie est refusée', () => {
  for (const j of [null, {}, { features: [] }, { features: [{}] }, reponse(0.2)]) assert.equal(lireCommune(j), null);
});

test('un code postal est envoyé comme code postal, un nom non', async (t) => {
  const adresses = [];
  t.mock.method(globalThis, 'fetch', async (u) => { adresses.push(u); return { ok: true, status: 200, json: async () => reponse(0.9) }; });
  await trouverCommune(' 93300 ');
  await trouverCommune('Saint-Étienne');
  assert.match(adresses[0], /q=93300&postcode=93300&/);
  assert.match(adresses[1], /q=Saint-%C3%89tienne&type=/);
});

test('un service en panne ne ressemble pas à une ville introuvable', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(() => trouverCommune('Lyon'), /ne répond pas/);
});

test('une saisie trop courte ne contacte pas le service', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', async () => { throw new Error('appel inattendu'); });
  assert.equal(await trouverCommune(' a '), null);
  assert.equal(f.mock.callCount(), 0);
});
