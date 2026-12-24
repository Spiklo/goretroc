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

test('photo : dimensions réduites et mauvais fichiers refusés', () => {
  const { dimensionsReduites, refusPhoto } = window.GORETROC_FORMULAIRE;
  assert.deepEqual({ ...dimensionsReduites(4032, 3024) }, { largeur: 1600, hauteur: 1200 });
  assert.deepEqual({ ...dimensionsReduites(800, 600) }, { largeur: 800, hauteur: 600 });
  assert.equal(refusPhoto({ type: 'image/jpeg', size: 8e6 }), '');
  for (const f of [{ type: 'application/pdf', size: 10 }, { type: 'image/svg+xml', size: 10 }, { type: 'image/jpeg', size: 40e6 }]) assert.notEqual(refusPhoto(f), '');
});

// Faux kit Appwrite : on vérifie ce que le site envoie, sans toucher au vrai service.
function client({ refus = false } = {}) {
  const appels = { fichiers: [], lignes: [] };
  const vide = class {};
  const w = {};
  const Appwrite = {
    Client: class { setEndpoint() { return this; } setProject() { return this; } }, Account: vide, Query: {},
    TablesDB: class { async createRow(x) { appels.lignes.push(x); return x; } },
    Storage: class {
      async createFile(x) { if (refus) throw new Error('interdit'); appels.fichiers.push(x); return { $id: 'photo1' }; }
      getFileView({ fileId }) { return `https://exemple/${fileId}/view`; }
    },
    ID: { unique: () => 'id' }, Role: { any: () => 'any', user: id => `user:${id}` },
    Permission: { read: r => `read(${r})`, update: r => `update(${r})`, delete: r => `delete(${r})` },
  };
  w.Appwrite = Appwrite;
  w.GORETROC_CONFIG = { databaseId: 'b', tableId: 't', storageBucketId: 's' };
  vm.runInNewContext(lire('appwrite-client.js'), { window: w, Appwrite });
  return { api: w.GORETROC_BACKEND, appels };
}
const annonce = { title: 'Doudoune', description: 'Taille M', category: 'Troc', city: 'Pantin', imageFile: { type: 'image/jpeg', size: 1000 } };

test('la photo est envoyée et reliée à l’annonce, modifiable par sa seule propriétaire', async () => {
  const { api: backend, appels } = client();
  await backend.createListing(annonce, { $id: 'u1' });
  assert.equal(appels.lignes[0].data.image_ids, 'photo1');
  assert.deepEqual([...appels.fichiers[0].permissions], ['read(any)', 'update(user:u1)', 'delete(user:u1)']);
  assert.equal(backend.imagePreviewUrl('photo1'), 'https://exemple/photo1/view');
});
test('stockage refusé : l’erreur est signalée et aucune annonce n’est créée', async () => {
  const { api: backend, appels } = client({ refus: true });
  await assert.rejects(backend.createListing(annonce, { $id: 'u1' }), e => e.photoRefusee === true);
  assert.equal(appels.lignes.length, 0);
});
