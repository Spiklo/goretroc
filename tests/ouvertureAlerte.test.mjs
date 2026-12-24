import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filtresAlerte, parametresOuverture } from '../src/lib/ouvertureAlerte.ts';

const alerte = {
  id: 'alerte-1', label: '« vélo » · 10 km', q: 'vélo', categorie: 'Sport', type: 'Don',
  lat: 48.91, lng: 2.38, rayonKm: 10, vueLe: '2026-12-01T00:00:00Z',
};

test('une alerte réglée sur 10 km garde son rayon et sa position', () => {
  assert.deepEqual(filtresAlerte(alerte), {
    q: 'vélo', type: 'Don', categorie: 'Sport', position: { lat: 48.91, lng: 2.38 }, rayonKm: 10,
  });
});

test('une position à 0 degré reste une vraie position', () => {
  assert.deepEqual(filtresAlerte({ ...alerte, lng: 0 }).position, { lat: 48.91, lng: 0 });
});

test('une alerte sans rayon ou sans position complète cherche partout', () => {
  for (const a of [{ ...alerte, rayonKm: null }, { ...alerte, lat: null }, { ...alerte, lng: null }]) {
    assert.equal(filtresAlerte(a).position, null);
    assert.equal(filtresAlerte(a).rayonKm, null);
  }
});

test("l'ouverture transmet l'identifiant, jamais la position", () => {
  const p = parametresOuverture(alerte, 123);
  assert.deepEqual(p, { q: 'vélo', categorie: 'Sport', type: 'Don', alerte: 'alerte-1', ouverture: '123' });
});
