import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cible, debutConservation, pastille, REGLAGES_DEPART } from '../src/lib/notifications.ts';

test('pastille : rien à zéro, 9+ au-delà de neuf', () => {
  assert.equal(pastille(0), undefined);
  assert.equal(pastille(-1), undefined);
  assert.equal(pastille(1), '1');
  assert.equal(pastille(9), '9');
  assert.equal(pastille(10), '9+');
});

test('un message ouvre sa conversation, le reste ouvre l’annonce', () => {
  assert.deepEqual(cible({ type: 'message', annonceId: 'a', conversationId: 'c' }), { pathname: '/conversation/[id]', params: { id: 'c' } });
  assert.deepEqual(cible({ type: 'favorite', annonceId: 'a', conversationId: null }), { pathname: '/annonce/[id]', params: { id: 'a' } });
  assert.deepEqual(cible({ type: 'nearby', annonceId: 'a', conversationId: null }), { pathname: '/annonce/[id]', params: { id: 'a' } });
  assert.equal(cible({ type: 'message', annonceId: 'a', conversationId: null }), null);
  assert.equal(cible({ type: 'nearby', annonceId: null, conversationId: null }), null);
});

test('90 jours affichés, comme dans la base', () => {
  assert.equal(debutConservation(Date.parse('2026-12-31T00:00:00Z')), '2026-10-02T00:00:00.000Z');
  assert.match(readFileSync(new URL('../supabase/migrations/008_goretroc_notifications.sql', import.meta.url), 'utf8'), /interval '90 days'/);
});

test('aucune ville suivie sans choix du membre', () => assert.equal(REGLAGES_DEPART.nomVille, null));
