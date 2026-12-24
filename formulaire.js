/* Aides du formulaire d'annonce : taille des champs sur iPhone et ville trouvée par le code postal. */
(() => {
  /* Safari zoome sur un champ dont le texte paraît plus petit que 16 px. Quand la page est affichée
     à 75 % (menu de Safari), elle est plus large que l'écran : on grossit les champs d'autant. */
  function facteurAffichage(largeurPage, ecran, paysage) {
    const cotes = [ecran.width, ecran.height];
    const largeurEcran = paysage ? Math.max(...cotes) : Math.min(...cotes);
    const facteur = largeurPage / largeurEcran;
    return Number.isFinite(facteur) ? Math.min(2, Math.max(1, facteur)) : 1;
  }

  /* API publique et gratuite de l'État, sans clé. Seul le code postal est envoyé. */
  async function communesDuCodePostal(code, chercher = fetch) {
    const stop = new AbortController();
    const minuterie = setTimeout(() => stop.abort(), 6000);
    try {
      const reponse = await chercher(`https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(code)}&fields=nom&format=json`,
        { signal: stop.signal, referrerPolicy: "no-referrer", credentials: "omit" });
      if (!reponse.ok) throw new Error(`Réponse ${reponse.status}`);
      const lignes = await reponse.json();
      if (!Array.isArray(lignes)) throw new Error("Réponse inattendue");
      const noms = lignes.map(l => l?.nom).filter(n => typeof n === "string" && n);
      return [...new Set(noms)].sort((a, b) => a.localeCompare(b, "fr"));
    } finally { clearTimeout(minuterie); }
  }

  function relierCodePostalEtVille({ code, ville, aide, choix, chercher }) {
    let demande = 0, dernierCode = "", villeAutomatique = false;
    const dire = texte => { aide.textContent = texte; };
    const remplir = nom => { ville.value = nom; villeAutomatique = true; };
    ville.addEventListener("input", () => { villeAutomatique = false; });
    code.addEventListener("input", async () => {
      const valeur = code.value.trim();
      if (valeur === dernierCode) return;
      dernierCode = valeur;
      const numero = ++demande; // une réponse en retard ne doit pas écraser la suivante
      choix.replaceChildren();
      if (!/^[0-9]{5}$/.test(valeur)) { dire(""); return; }
      dire("Recherche de la ville…");
      let noms;
      try { noms = await communesDuCodePostal(valeur, chercher); }
      catch {
        if (numero !== demande) return;
        dernierCode = ""; // permet de réessayer avec le même code
        if (villeAutomatique) ville.value = "";
        dire("Ville introuvable pour le moment : écrivez-la à la main.");
        return;
      }
      if (numero !== demande) return;
      if (noms.length === 1) { remplir(noms[0]); dire(`Ville trouvée : ${noms[0]}.`); return; }
      if (!noms.length) {
        if (villeAutomatique) ville.value = "";
        dire("Aucune ville pour ce code postal : vérifiez-le ou écrivez la ville à la main.");
        return;
      }
      if (!noms.includes(ville.value.trim())) ville.value = "";
      dire(`${noms.length} villes ont ce code postal. Choisissez la vôtre :`);
      choix.replaceChildren(...noms.map(nom => {
        const bouton = document.createElement("button");
        bouton.type = "button"; bouton.className = "chip"; bouton.textContent = nom;
        bouton.addEventListener("click", () => { remplir(nom); choix.replaceChildren(); dire(`Ville choisie : ${nom}.`); });
        return bouton;
      }));
    });
  }

  const POIDS_MAX = 5 * 1024 * 1024, POIDS_ORIGINAL_MAX = 30 * 1024 * 1024, COTE_MAX = 1600;

  function dimensionsReduites(largeur, hauteur, max = COTE_MAX) {
    const echelle = Math.min(1, max / Math.max(largeur, hauteur));
    return { largeur: Math.max(1, Math.round(largeur * echelle)), hauteur: Math.max(1, Math.round(hauteur * echelle)) };
  }

  /* Renvoie le message à afficher, ou "" si le fichier convient. Le SVG est refusé : il peut contenir du code. */
  function refusPhoto(fichier) {
    if (!fichier.type.startsWith("image/") || fichier.type === "image/svg+xml") return "Ce fichier n’est pas une photo JPEG, PNG ou WebP.";
    if (fichier.size > POIDS_ORIGINAL_MAX) return "Cette photo est trop lourde.";
    return "";
  }

  /* Redessine la photo en JPEG : plus légère, et sans les données cachées comme le lieu de prise de vue. */
  async function preparerPhoto(fichier) {
    const refus = refusPhoto(fichier);
    if (refus) throw new Error(refus);
    const adresse = URL.createObjectURL(fichier);
    try {
      const image = new Image();
      image.src = adresse;
      try { await image.decode(); } catch { throw new Error("Cette photo est illisible."); }
      const { largeur, hauteur } = dimensionsReduites(image.naturalWidth, image.naturalHeight);
      const toile = document.createElement("canvas");
      toile.width = largeur; toile.height = hauteur;
      const dessin = toile.getContext("2d");
      dessin.fillStyle = "#fff"; dessin.fillRect(0, 0, largeur, hauteur);
      dessin.drawImage(image, 0, 0, largeur, hauteur);
      const donnees = await new Promise(fini => toile.toBlob(fini, "image/jpeg", 0.85));
      if (!donnees || donnees.size > POIDS_MAX) throw new Error("Cette photo n’a pas pu être préparée.");
      return new File([donnees], "photo.jpg", { type: "image/jpeg" });
    } finally { URL.revokeObjectURL(adresse); }
  }

  window.GORETROC_FORMULAIRE = { facteurAffichage, communesDuCodePostal, relierCodePostalEtVille, dimensionsReduites, refusPhoto, preparerPhoto };

  if (window.matchMedia?.("(pointer: coarse)").matches) {
    const ajuster = () => document.documentElement.style.setProperty("--facteur-affichage",
      facteurAffichage(document.documentElement.clientWidth, window.screen, window.matchMedia("(orientation: landscape)").matches).toFixed(3));
    ajuster();
    window.addEventListener("resize", ajuster);
  }
})();
