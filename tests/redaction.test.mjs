import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preparer, typeDepuisParametre } from '../src/lib/redaction.ts';

test('chaque type choisi est gardé, y compris « Je cherche »', () => {
  for (const t of ['Echange', 'Don', 'Service', 'Recherche']) assert.equal(typeDepuisParametre(t), t);
});

test('un type absent ou inconnu devient « Echange »', () => {
  for (const x of [undefined, '', 'Vente', 'toString', ['Don']]) assert.equal(typeDepuisParametre(x), 'Echange');
});

test("le texte d'une recherche ne parle ni d'échange ni d'état", () => {
  const { titre, description } = preparer('je cherche  un vélo enfant', 'Recherche');
  assert.equal(titre, 'Un vélo enfant');
  assert.match(description, /^Je cherche un vélo enfant\. /);
  assert.doesNotMatch(description, /échange|bon état/i);
});

test('les textes des autres types ne changent pas', () => {
  assert.equal(preparer('je donne une table', 'Don').description,
    'Je donne une table. En bon état. À donner gratuitement, à venir récupérer. Contactez-moi par la messagerie GORETROC.');
  assert.match(preparer('une table', 'Echange').description, /En bon état\. Je l’échange volontiers/);
});
