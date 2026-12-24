// Lancer : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const lire = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const element = (value = '') => ({
  value, textContent: '', enfants: [], ecoute: {},
  addEventListener(nom, f) { this.ecoute[nom] = f; },
  replaceChildren(...e) { this.enfants = e; },
});
const window = {};
vm.runInNewContext(lire('formulaire.js'), { window, AbortController, setTimeout, clearTimeout, encodeURIComponent, document: { createElement: () => element() } });
const { facteurAffichage, relierCodePostalEtVille } = window.GORETROC_FORMULAIRE;

const villes = { 94120: ['Fontenay-sous-Bois'], 93300: ['Aubervilliers'], 78120: ['Rambouillet', 'Clairefontaine-en-Yvelines'], 99999: [] };
const api = async url => ({ ok: true, json: async () => villes[new URL(url).searchParams.get('codePostal')].map(nom => ({ nom })) });
function formulaire(chercher = api, villeDepart = '') {
  const f = { code: element(), ville: element(villeDepart), aide: element(), choix: element(), chercher };
  relierCodePostalEtVille(f);
  f.saisir = c => { f.code.value = c; return f.code.ecoute.input(); };
  return f;
}

test('les champs font au moins 16 px et Safari ne grossit pas les textes', () => {
  const css = lire('styles.css');
  assert.match(css, /html\{[^}]*-webkit-text-size-adjust:100%/);
  assert.match(css, /\.field\{[^}]*font:500 calc\(16px\*var\(--facteur-affichage,1\)\)/);
  assert.match(css, /\.searchbox input\{[^}]*font:500 calc\(16px\*var\(--facteur-affichage,1\)\)/);
});
test('page affichée à 75 % : les champs grossissent pour éviter le zoom', () => {
  assert.equal(facteurAffichage(430, { width: 430, height: 932 }, false), 1);
  assert.ok(Math.abs(facteurAffichage(573, { width: 430, height: 932 }, false) - 4 / 3) < 0.01);
  assert.equal(facteurAffichage(932, { width: 430, height: 932 }, true), 1);
  assert.equal(facteurAffichage(300, { width: 430, height: 932 }, false), 1);
});
test('un nouveau code postal remplace la ville affichée', async () => {
  const f = formulaire(api, 'Aubervilliers');
  await f.saisir('94120');
  assert.equal(f.ville.value, 'Fontenay-sous-Bois');
  await f.saisir('93300');
  assert.equal(f.ville.value, 'Aubervilliers');
});
test('plusieurs villes : le membre choisit', async () => {
  const f = formulaire(api, 'Aubervilliers');
  await f.saisir('78120');
  assert.equal(f.ville.value, '');
  assert.deepEqual(f.choix.enfants.map(b => b.textContent), ['Clairefontaine-en-Yvelines', 'Rambouillet']);
  f.choix.enfants[1].ecoute.click();
  assert.equal(f.ville.value, 'Rambouillet');
  assert.equal(f.choix.enfants.length, 0);
});
test('service en panne ou code inconnu : la ville écrite à la main reste', async () => {
  const f = formulaire(async () => { throw new Error('panne'); });
  f.ville.value = 'Pantin'; f.ville.ecoute.input();
  await f.saisir('93500');
  assert.equal(f.ville.value, 'Pantin');
  assert.match(f.aide.textContent, /à la main/);
  const g = formulaire(api, 'Pantin');
  await g.saisir('99999');
  assert.equal(g.ville.value, 'Pantin');
});
test('une réponse en retard n’écrase pas la plus récente', async () => {
  let liberer;
  const lent = async url => { if (url.includes('94120')) await new Promise(r => { liberer = r; }); return api(url); };
  const f = formulaire(lent);
  const premiere = f.saisir('94120');
  await f.saisir('93300');
  liberer(); await premiere;
  assert.equal(f.ville.value, 'Aubervilliers');
});
test('« Troc (échange) » s’affiche mais la valeur enregistrée reste « Troc »', () => {
  assert.match(lire('app.js'), /<option value="Troc">Troc \(échange\)<\/option>/);
  assert.match(lire('index.html'), /data-category="Troc">⇄ Troc \(échange\)</);
});
