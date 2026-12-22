// GORETROC : génère des pages simples, lisibles par Google, pour chaque annonce active,
// chaque ville et chaque catégorie, plus un plan du site (sitemap.xml).
// Lancé chaque jour par GitHub Actions (.github/workflows/seo.yml). Aucune dépendance.
// Données : uniquement les annonces publiques (clé publique Supabase, règles d'accès appliquées).
import { mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const SUPABASE_URL = process.env.SUPABASE_URL ?? 'https://yyxhxwtreuqegoohfywz.supabase.co';
const CLE_PUBLIQUE = process.env.SUPABASE_KEY ?? 'sb_publishable_kAJXsvP0Ah4gqqGS_qqrdg_u8BbhEsA';
const SITE = 'https://spiklo.github.io/goretroc/test';
const BASE = '/goretroc/test';
const SORTIE = process.env.SORTIE ?? 'test';

const CONTREPARTIE = { Echange: 'À échanger', Don: 'Gratuit', Service: 'Coup de main', Recherche: 'Recherché' };
const TYPE = { Echange: 'Échange', Don: 'Don', Service: 'Service', Recherche: 'Je cherche' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'autre';
const court = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
const ville = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

async function lireAnnonces() {
  if (process.env.DATA_FILE) return JSON.parse(await readFile(process.env.DATA_FILE, 'utf8'));
  const champs = 'id,title,description,category,ad_type,wanted,city,postal_code,item_condition,created_at,gt_ad_photos(url,position)';
  const toutes = [];
  for (let debut = 0; ; debut += 1000) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/gt_ads?select=${champs}&status=eq.active&order=created_at.desc`, {
      headers: { apikey: CLE_PUBLIQUE, Authorization: `Bearer ${CLE_PUBLIQUE}`, Range: `${debut}-${debut + 999}` },
    });
    if (!r.ok) throw new Error(`Supabase ${r.status} : ${await r.text()}`);
    const lot = await r.json();
    toutes.push(...lot);
    if (lot.length < 1000) break;
  }
  return toutes;
}

const STYLE = `
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,sans-serif;background:linear-gradient(160deg,#E4E7EE,#CDD2DC);color:#1E2533;min-height:100vh}
header{background:rgba(246,249,255,.92);border-bottom:1px solid rgba(92,102,122,.2)}
.barre{max-width:1100px;margin:auto;display:flex;align-items:center;gap:14px;padding:12px 20px}
.barre img{width:40px;height:40px;border-radius:10px}.barre b{font-size:20px;letter-spacing:1.5px;flex:1}
.bouton{display:inline-block;background:linear-gradient(135deg,#3BE0BE,#14B8A6,#0E9FB5);color:#fff;font-weight:800;text-decoration:none;padding:12px 20px;border-radius:999px}
main{max-width:1100px;margin:auto;padding:24px 20px 60px}
h1{font-size:30px;margin:6px 0 4px}h2{font-size:21px;margin:28px 0 12px}
.fil{font-size:13px;color:#555E70}.fil a{color:#0B7F73}
.grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}
.carte{background:#fff;border-radius:18px;padding:8px 8px 12px;text-decoration:none;color:inherit;box-shadow:0 6px 14px rgba(58,67,86,.1)}
.carte .ph{aspect-ratio:1;border-radius:14px;background:#E6E9EF center/cover no-repeat}
.carte b{display:block;margin:8px 4px 2px;font-size:15px}.carte i{font-style:normal;color:#0B7F73;font-weight:800;margin:0 4px;font-size:14px}
.carte small{display:block;color:#555E70;margin:2px 4px}
.fiche{display:grid;grid-template-columns:1.4fr 1fr;gap:20px}@media(max-width:800px){.fiche{grid-template-columns:1fr}}
.bloc{background:#fff;border-radius:20px;padding:18px;margin-bottom:14px;box-shadow:0 4px 12px rgba(58,67,86,.08)}
.photo{width:100%;border-radius:20px;aspect-ratio:4/3;object-fit:cover;background:#E6E9EF}
.prix{color:#0B7F73;font-size:22px;font-weight:800;margin:6px 0}
.liens a{display:inline-block;margin:4px 8px 4px 0;color:#0B7F73}
footer{text-align:center;color:#555E70;font-size:13px;padding:30px}footer a{color:#555E70}`;

function page({ titre, description, canonique, image, contenu, jsonld }) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonique)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="GORETROC"><meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonique)}"><meta property="og:image" content="${esc(image || SITE + '/og-goretroc.png')}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0B1D24"><link rel="icon" href="${BASE}/favicon.ico">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<style>${STYLE}</style></head><body>
<header><div class="barre"><a href="${BASE}/"><img src="${BASE}/apple-touch-icon.png" alt="GORETROC"></a><b>GORETROC</b><a class="bouton" href="${BASE}/deposer">Déposer une annonce</a></div></header>
<main>${contenu}</main>
<footer>GORETROC · le troc et le don entre voisins · <a href="${BASE}/annonces/">Toutes les annonces</a> · <a href="${BASE}/mission">Notre mission</a> · <a href="${BASE}/cgu">Conditions générales</a> · <a href="${BASE}/confidentialite">Confidentialité</a></footer>
</body></html>`;
}

// Mise en page du plan du site quand un humain l'ouvre dans un navigateur (Google l'ignore)
const XSL = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
<xsl:output method="html" encoding="UTF-8"/>
<xsl:template match="/"><html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Plan du site GORETROC</title>
<style>body{font-family:-apple-system,Inter,sans-serif;background:#E4E7EE;color:#1E2533;margin:0;padding:24px}h1{font-size:24px}p{color:#555E70}
ul{list-style:none;padding:0}li{background:#fff;border-radius:14px;padding:12px 14px;margin-bottom:8px}a{color:#0B7F73;font-weight:700;word-break:break-all}small{display:block;color:#555E70;margin-top:2px}</style></head>
<body><h1>Plan du site GORETROC</h1><p>Cette page sert aux moteurs de recherche comme Google. <xsl:value-of select="count(s:urlset/s:url)"/> pages, mises à jour chaque nuit.</p>
<ul><xsl:for-each select="s:urlset/s:url"><li><a href="{s:loc}"><xsl:value-of select="s:loc"/></a><small>Mise à jour : <xsl:value-of select="s:lastmod"/></small></li></xsl:for-each></ul></body></html></xsl:template>
</xsl:stylesheet>
`;

const photo1 = (a) => [...(a.gt_ad_photos ?? [])].sort((x, y) => x.position - y.position)[0]?.url ?? '';
const carte = (a) => `<a class="carte" href="${BASE}/annonces/${a.id}.html"><div class="ph" style="background-image:url('${esc(photo1(a))}')"></div><b>${esc(court(a.title, 60))}</b><i>${esc(CONTREPARTIE[a.ad_type] ?? '')}</i><small>${esc(ville(a.city))}</small></a>`;

async function main() {
  const annonces = await lireAnnonces();
  const dossier = join(SORTIE, 'annonces');
  const dossierTroc = join(SORTIE, 'troc');
  await rm(dossier, { recursive: true, force: true });
  await rm(dossierTroc, { recursive: true, force: true });
  await mkdir(dossier, { recursive: true });
  await mkdir(dossierTroc, { recursive: true });
  const urls = [`${SITE}/`, `${SITE}/annonces/`];

  const parVille = new Map(), parCat = new Map();
  for (const a of annonces) {
    const v = ville(a.city);
    if (!parVille.has(v)) parVille.set(v, []); parVille.get(v).push(a);
    if (!parCat.has(a.category)) parCat.set(a.category, []); parCat.get(a.category).push(a);
  }

  // 1. une page par annonce
  for (const a of annonces) {
    const v = ville(a.city), contre = CONTREPARTIE[a.ad_type] ?? '';
    const titre = `${court(a.title, 60)} · ${contre} à ${v} | GORETROC`;
    const description = court(`${TYPE[a.ad_type] ?? ''} à ${v}${a.postal_code ? ' (' + a.postal_code + ')' : ''} : ${a.description}`, 158);
    const img = photo1(a);
    const autres = (parVille.get(v) ?? []).filter((x) => x.id !== a.id).slice(0, 8);
    const contenu = `<p class="fil"><a href="${BASE}/annonces/">Annonces</a> › <a href="${BASE}/troc/${slug(v)}.html">${esc(v)}</a> › <a href="${BASE}/troc/categorie-${slug(a.category)}.html">${esc(a.category)}</a></p>
<div class="fiche"><div>${img ? `<img class="photo" src="${esc(img)}" alt="${esc(a.title)}">` : ''}
<div class="bloc"><h1>${esc(a.title)}</h1><div class="prix">${esc(contre)}</div><p class="fil">${esc(v)}${a.postal_code ? ' ' + esc(a.postal_code) : ''} · ${esc(TYPE[a.ad_type] ?? '')} · ${esc(a.category)}${a.item_condition ? ' · ' + esc(a.item_condition) : ''}</p>
<p>${esc(a.description).replace(/\n/g, '<br>')}</p>${a.wanted ? `<p><b>En échange, je cherche :</b> ${esc(a.wanted)}</p>` : ''}</div></div>
<div><div class="bloc"><p>Intéressé(e) ? Contacte le membre ou propose un échange dans GORETROC.</p><a class="bouton" href="${BASE}/annonce/${a.id}">Voir l’annonce dans GORETROC</a>
<p class="fil" style="margin-top:14px">Remise en main propre. Rencontrez-vous dans un lieu public.</p></div></div></div>
${autres.length ? `<h2>Autres annonces à ${esc(v)}</h2><div class="grille">${autres.map(carte).join('')}</div>` : ''}`;
    const jsonld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Annonces', item: `${SITE}/annonces/` },
      { '@type': 'ListItem', position: 2, name: v, item: `${SITE}/troc/${slug(v)}.html` },
      { '@type': 'ListItem', position: 3, name: a.title, item: `${SITE}/annonces/${a.id}.html` }] };
    await writeFile(join(dossier, `${a.id}.html`), page({ titre, description, canonique: `${SITE}/annonces/${a.id}.html`, image: img, contenu, jsonld }));
    urls.push(`${SITE}/annonces/${a.id}.html`);
  }

  // 2. une page par ville et par catégorie
  for (const [v, liste] of parVille) {
    const s = slug(v);
    await writeFile(join(dossierTroc, `${s}.html`), page({
      titre: `Troc, dons et services à ${v} | GORETROC`,
      description: `${liste.length} annonce${liste.length > 1 ? 's' : ''} de troc, de dons gratuits et de coups de main entre voisins à ${v}. Gratuit, sans commission.`,
      canonique: `${SITE}/troc/${s}.html`,
      contenu: `<p class="fil"><a href="${BASE}/annonces/">Annonces</a> › ${esc(v)}</p><h1>Troc et dons à ${esc(v)}</h1><p>Objets à échanger, dons gratuits et coups de main proposés par les voisins de ${esc(v)}.</p><div class="grille">${liste.map(carte).join('')}</div>`,
    }));
    urls.push(`${SITE}/troc/${s}.html`);
  }
  for (const [c, liste] of parCat) {
    const s = `categorie-${slug(c)}`;
    await writeFile(join(dossierTroc, `${s}.html`), page({
      titre: `${c} : troc et dons entre voisins | GORETROC`,
      description: `${liste.length} annonce${liste.length > 1 ? 's' : ''} ${c.toLowerCase()} à échanger ou à donner près de chez vous sur GORETROC.`,
      canonique: `${SITE}/troc/${s}.html`,
      contenu: `<p class="fil"><a href="${BASE}/annonces/">Annonces</a> › ${esc(c)}</p><h1>${esc(c)} à échanger ou à donner</h1><div class="grille">${liste.map(carte).join('')}</div>`,
    }));
    urls.push(`${SITE}/troc/${s}.html`);
  }

  // 3. sommaire de toutes les annonces
  const villes = [...parVille.keys()].sort((x, y) => x.localeCompare(y, 'fr'));
  const cats = [...parCat.keys()].sort((x, y) => x.localeCompare(y, 'fr'));
  await writeFile(join(dossier, 'index.html'), page({
    titre: 'Toutes les annonces de troc et de dons | GORETROC',
    description: `${annonces.length} annonces de troc, de dons et de services entre voisins, partout en France. Gratuit, sans commission.`,
    canonique: `${SITE}/annonces/`,
    contenu: `<h1>Toutes les annonces</h1><p>Échangez, donnez et rendez service près de chez vous.</p>
<h2>Par ville</h2><div class="liens">${villes.map((v) => `<a href="${BASE}/troc/${slug(v)}.html">${esc(v)} (${parVille.get(v).length})</a>`).join('')}</div>
<h2>Par catégorie</h2><div class="liens">${cats.map((c) => `<a href="${BASE}/troc/categorie-${slug(c)}.html">${esc(c)} (${parCat.get(c).length})</a>`).join('')}</div>
<h2>Les plus récentes</h2><div class="grille">${annonces.slice(0, 60).map(carte).join('')}</div>`,
  }));

  // 4. plan du site
  const jour = new Date().toISOString().slice(0, 10);
  await writeFile(join(SORTIE, 'sitemap.xsl'), XSL);
  await writeFile(join(SORTIE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="${BASE}/sitemap.xsl"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${jour}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  console.log(`${annonces.length} annonces, ${parVille.size} villes, ${parCat.size} catégories, ${urls.length} adresses dans le plan du site.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
