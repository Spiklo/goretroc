import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// Safari sur iPhone zoome tout seul sur un champ de saisie dont le texte fait moins de 16 px.
test('les champs de saisie font au moins 16 px', () => {
  const src = new URL('../src/', import.meta.url);
  let vus = 0;
  for (const f of readdirSync(src, { recursive: true }).filter((n) => n.endsWith('.tsx'))) {
    const code = readFileSync(new URL(f.split('/').map(encodeURIComponent).join('/'), src), 'utf8');
    if (!code.includes('<TextInput')) continue;
    for (const [, nom, taille] of code.matchAll(/^\s*(input|zone|champ): \{[^}]*?fontSize: (\d+)/gm)) {
      vus += 1;
      assert.ok(Number(taille) >= 16, `${f} : ${nom} fait ${taille} px`);
    }
  }
  assert.ok(vus >= 7, `seulement ${vus} styles de champ trouvés`);
});
