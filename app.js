const seedListings = [
 {id:1,title:"Vélo de ville vintage",category:"Troc",kind:"Objet",price:"À échanger",description:"Vélo en bon état, quelques traces d’usage. Je cherche une petite étagère ou proposez-moi votre idée !",location:"Aubervilliers",distance:"0,8 km",emoji:"🚲",tone:"#e6eee0",owner:"Camille",time:"Il y a 2 h"},
 {id:2,title:"Un coup de main pour déménager",category:"Services",kind:"Service",price:"Contre un repas",description:"Disponible samedi matin pour porter des cartons et aider au petit déménagement. Secteur mairie.",location:"Pantin",distance:"1,4 km",emoji:"📦",tone:"#f3e8d8",owner:"Yanis",time:"Il y a 4 h"},
 {id:3,title:"Lot de plantes d’intérieur",category:"Don",kind:"Objet",price:"Gratuit",description:"Trois plantes faciles à vivre cherchent une nouvelle maison. À venir récupérer.",location:"La Villette",distance:"2,1 km",emoji:"🪴",tone:"#e5efe5",owner:"Sarah",time:"Hier"},
 {id:4,title:"Cours de guitare débutant",category:"Troc",kind:"Service",price:"Contre cours de cuisine",description:"Je peux apprendre les bases de la guitare à votre rythme. Échange de savoir-faire bienvenu.",location:"Aubervilliers",distance:"1,1 km",emoji:"🎸",tone:"#eee6f0",owner:"Thomas",time:"Hier"},
 {id:5,title:"Table basse en bois",category:"Objets",kind:"Objet",price:"25 €",description:"Table basse solide, style scandinave. Quelques marques discrètes, à récupérer sur place.",location:"Saint-Denis",distance:"2,8 km",emoji:"🪵",tone:"#efe7dc",owner:"Nora",time:"Il y a 2 j"},
 {id:6,title:"Réparation vélo à domicile",category:"Services",kind:"Service",price:"Échange de service",description:"Réglage des freins, crevaison et petites réparations. Je cherche un coup de main en informatique.",location:"Pantin",distance:"1,7 km",emoji:"🛠️",tone:"#e8ebee",owner:"Mehdi",time:"Il y a 2 j"}
];
let listings = [];
let currentUser = null;
let backendOnline = false;
let favorites = JSON.parse(localStorage.getItem("goretroc_favorites") || "[]").map(String);
let activeCategory = "Tout", searchTerm = "", newestFirst = true, currentView = "home";
const grid = document.getElementById("listingGrid"), modal = document.getElementById("modalBackdrop"), modalContent = document.getElementById("modalContent");
const save = () => {localStorage.setItem("goretroc_favorites",JSON.stringify(favorites));};
const fromRemoteRow = row => ({
 id:String(row.$id), title:row.title||"Annonce", category:row.category||"Objets",
 kind:row.listing_type==="service"?"Service":"Objet",
 imageUrl:row.image_ids?window.GORETROC_BACKEND.imagePreviewUrl(row.image_ids):"",
 price:row.listing_type==="donation"?"Gratuit":"À échanger",
 description:row.description||"", location:row.city||"Local",
 distance:"Local", emoji:row.listing_type==="service"?"🤝":(row.listing_type==="donation"?"🎁":"📦"),
 tone:"#e6ebff", owner:row.owner_name||"Membre GORETROC",
 time:row.$createdAt?new Date(row.$createdAt).toLocaleDateString("fr-FR"):""
});
async function refreshListings(){
 const api=window.GORETROC_BACKEND;
 if(!api?.ready){backendOnline=false;listings=[];render();toast("Connexion Appwrite indisponible.");return;}
 try{
   const rows=await api.listPublicListings();
   listings=rows.map(fromRemoteRow);
   backendOnline=true;render();
 }catch(err){
   backendOnline=false;listings=[];render();
   toast("Impossible de charger les annonces : "+(err.message||"vérifiez les droits Appwrite"));
 }
}
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove("show"),2300)}
function render(){
 let data=[...listings]; if(currentView==="favorites")data=data.filter(x=>favorites.includes(String(x.id)));
 if(activeCategory!=="Tout")data=data.filter(x=>x.category===activeCategory || (activeCategory==="Objets"&&x.kind==="Objet") || (activeCategory==="Services"&&x.kind==="Service"));
 if(searchTerm)data=data.filter(x=>(x.title+" "+x.description+" "+x.location+" "+x.category).toLowerCase().includes(searchTerm));
 if(newestFirst)data.reverse();
 grid.innerHTML=data.map(x=>`<article class="listing-card" data-id="${x.id}"><div class="listing-image" style="background:${x.tone||'#e6ebff'}">${x.imageUrl?`<img class="listing-photo" src="${escapeHTML(x.imageUrl)}" alt="${escapeHTML(x.title)}" loading="lazy">`:`<span class="image-emoji">${escapeHTML(x.emoji||"📦")}</span>`}<span class="type-pill">${escapeHTML(x.category.toUpperCase())}</span><button class="heart-btn ${favorites.includes(String(x.id))?"is-fav":""}" data-fav="${x.id}" aria-label="Ajouter aux favoris">${favorites.includes(String(x.id))?"♥":"♡"}</button></div><div class="listing-body"><h3 class="listing-title">${escapeHTML(x.title)}</h3><p class="listing-desc">${escapeHTML(x.description)}</p><div class="listing-meta"><span class="listing-location">⌖ ${escapeHTML(x.location)} · ${escapeHTML(x.distance||"Local")}</span><strong class="listing-price">${escapeHTML(x.price)}</strong></div></div></article>`).join("");
 document.getElementById("emptyState").classList.toggle("hidden",data.length>0);grid.classList.toggle("hidden",data.length===0);
 document.querySelectorAll(".chip").forEach(b=>b.classList.toggle("active",b.dataset.category===activeCategory));
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.go===currentView));
}
function openModal(html){modalContent.innerHTML=html;modal.classList.remove("hidden")}
function closeModal(){modal.classList.add("hidden")}
function detail(id){const x=listings.find(a=>a.id===id);if(!x)return;openModal(`<div class="detail-visual" style="background:${x.tone||'#e6ebff'}">${x.imageUrl?`<img class="detail-photo" src="${escapeHTML(x.imageUrl)}" alt="${escapeHTML(x.title)}">`:escapeHTML(x.emoji||"📦")}</div><span class="eyebrow">${escapeHTML(x.category.toUpperCase())} · ${escapeHTML(x.kind.toUpperCase())}</span><h2 id="modalTitle">${escapeHTML(x.title)}</h2><div class="detail-price">${escapeHTML(x.price)}</div><div class="detail-meta">⌖ ${escapeHTML(x.location)} · ${escapeHTML(x.distance||"À proximité")} &nbsp; • &nbsp; Publié ${escapeHTML(x.time||"à l’instant")}</div><p class="detail-description">${escapeHTML(x.description)}</p><div class="detail-meta">Proposé par <strong>${escapeHTML(x.owner||"Membre GORETROC")}</strong></div><div class="detail-actions"><button class="secondary-btn" id="detailFav">${favorites.includes(String(id))?"♥ Enregistré":"♡ Favori"}</button><button class="primary-btn" id="contactBtn">Contacter</button></div>`);document.getElementById("detailFav").onclick=()=>toggleFav(id);document.getElementById("contactBtn").onclick=()=>{closeModal();openMessages(x.owner,x.title)}}
function toggleFav(id){favorites=favorites.includes(String(id))?favorites.filter(x=>x!==String(id)):[...favorites,String(id)];save();render();const b=document.getElementById("detailFav");if(b)b.textContent=favorites.includes(String(id))?"♥ Enregistré":"♡ Favori";toast(favorites.includes(String(id))?"Ajouté aux favoris":"Retiré des favoris")}
function publish(){
 if(!currentUser){authModal("Connectez-vous pour publier une annonce.");return;}
 openModal(`<span class="eyebrow">FAITES CIRCULER</span><h2 id="modalTitle">Déposer une annonce</h2><form id="listingForm">
 <label class="form-label">Titre de l’annonce *</label><input class="field" name="title" maxlength="60" required placeholder="Ex. : Vélo, cours de guitare…">
 <div class="form-grid"><div><label class="form-label">Catégorie *</label><select class="field" name="category"><option value="Troc">Troc (échange)</option><option>Objets</option><option>Services</option><option>Don</option></select></div>
 <div><label class="form-label">Type</label><select class="field" name="kind"><option>Objet</option><option>Service</option></select></div></div>
 <label class="form-label">Ce que vous proposez / recherchez *</label><textarea class="field field-area" name="description" required maxlength="350" placeholder="Décrivez votre annonce et ce que vous souhaitez en échange…"></textarea>
 <div class="form-grid"><div><label class="form-label" for="listingPostal">Code postal</label><input class="field" id="listingPostal" name="postal_code" maxlength="5" inputmode="numeric" autocomplete="postal-code" placeholder="93300" aria-describedby="cityHelp"></div>
 <div><label class="form-label" for="listingCity">Ville *</label><input class="field" id="listingCity" name="location" required maxlength="120" autocomplete="address-level2" placeholder="Votre ville"></div></div>
 <p class="form-help" id="cityHelp" role="status"></p><div class="city-choices" id="cityChoices"></div>
 <label class="form-label" for="listingPhoto">Photo (facultative)</label><input class="field" id="listingPhoto" type="file" name="image" accept="image/jpeg,image/png,image/webp">
 <p class="form-help" id="listingError" role="alert"></p>
 <div class="form-actions"><button type="button" class="secondary-btn" id="cancelPublish">Annuler</button><button class="primary-btn" type="submit">Publier l’annonce</button></div></form>`);
 window.GORETROC_FORMULAIRE.relierCodePostalEtVille({code:document.getElementById("listingPostal"),ville:document.getElementById("listingCity"),aide:document.getElementById("cityHelp"),choix:document.getElementById("cityChoices")});
 document.getElementById("cancelPublish").onclick=closeModal;
 let sansPhoto=false;const erreur=document.getElementById("listingError"),bouton=document.querySelector('#listingForm [type="submit"]');
 document.getElementById("listingPhoto").onchange=()=>{sansPhoto=false;erreur.textContent="";bouton.textContent="Publier l’annonce";};
 document.getElementById("listingForm").onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.target);const submit=bouton;submit.disabled=true;submit.textContent="Publication…";erreur.textContent="";
  try{
   const photo=f.get("image");let imageFile=null;
   if(photo&&photo.size&&!sansPhoto){
    try{imageFile=await window.GORETROC_FORMULAIRE.preparerPhoto(photo);}catch(err){throw Object.assign(err,{photoRefusee:true});}
   }
   const category=String(f.get("category"));
   const kind=String(f.get("kind"));
   const listingType=category==="Don"?"donation":(category==="Services"||kind==="Service"?"service":"barter");
   await window.GORETROC_BACKEND.createListing({
    title:String(f.get("title")).trim(),description:String(f.get("description")).trim(),
    category,listing_type:listingType,city:String(f.get("location")).trim(),
    postal_code:String(f.get("postal_code")).trim(),imageFile
   },currentUser);
   closeModal();activeCategory="Tout";searchTerm="";document.getElementById("searchInput").value="";currentView="home";
   await refreshListings();toast("Annonce enregistrée sur GORETROC.");
  }catch(err){
   submit.disabled=false;sansPhoto=Boolean(err.photoRefusee);submit.textContent=sansPhoto?"Publier sans photo":"Publier l’annonce";
   erreur.textContent=(err.message||"Échec de la publication.")+(sansPhoto?" Vous pouvez en choisir une autre ou publier sans photo.":"");
  }
 };
}
function openMessages(person="Membre GORETROC",subject="Votre annonce"){
 openModal(`<div class="message-panel"><span class="eyebrow">MESSAGERIE</span><h2 id="modalTitle">Messagerie en préparation</h2>
 <p class="detail-description">La messagerie entre membres n’est pas encore activée. Pour éviter de te faire croire qu’un message est envoyé, cette fonction restera indisponible jusqu’à la création et la sécurisation de sa table Appwrite.</p>
 <div class="form-actions"><button class="primary-btn" id="closeMessages">Fermer</button></div></div>`);
 document.getElementById("closeMessages").onclick=closeModal;
}

function authModal(message="Accédez à votre espace GORETROC."){
 openModal(`<div class="profile-panel"><span class="eyebrow">ESPACE MEMBRE</span><h2 id="modalTitle">Connexion / inscription</h2><p class="detail-meta">${escapeHTML(message)}</p>
 <form id="authForm" novalidate><div id="authNameWrap"><label class="form-label" for="authName">Prénom *</label><input class="field" id="authName" name="name" maxlength="80" autocomplete="given-name" required placeholder="Votre prénom"></div>
 <label class="form-label" for="authEmail">Adresse e-mail *</label><input class="field" id="authEmail" type="email" name="email" required autocomplete="email" placeholder="vous@exemple.fr">
 <label class="form-label" for="authPassword">Mot de passe *</label><input class="field" id="authPassword" type="password" name="password" required minlength="8" autocomplete="new-password" placeholder="8 caractères minimum">
 <p id="authError" class="detail-meta" role="alert" aria-live="polite"></p>
 <div class="form-actions"><button class="secondary-btn" type="button" id="loginMode">Se connecter</button><button class="primary-btn" type="submit" id="registerMode">Créer mon compte</button></div></form>
 <p class="detail-meta">En créant un compte, vous acceptez que votre adresse e-mail soit utilisée pour l’authentification. <a href="/goretroc/test/confidentialite" target="_blank" rel="noopener">Lire la politique de confidentialité</a></p></div>`);
 let mode="register";
 const form=document.getElementById("authForm");
 const nameWrap=document.getElementById("authNameWrap");
 const nameInput=document.getElementById("authName");
 const passwordInput=document.getElementById("authPassword");
 const submit=document.getElementById("registerMode");
 const errorBox=document.getElementById("authError");
 const setMode=next=>{
  mode=next;
  const registering=mode==="register";
  nameWrap.hidden=!registering;
  nameInput.required=registering;
  passwordInput.autocomplete=registering?"new-password":"current-password";
  submit.textContent=registering?"Créer mon compte":"Se connecter";
  document.getElementById("loginMode").textContent=registering?"Déjà membre ? Connexion":"Mode inscription";
  errorBox.textContent="";
 };
 document.getElementById("loginMode").onclick=()=>setMode(mode==="register"?"login":"register");
 form.onsubmit=async e=>{
  e.preventDefault();
  errorBox.textContent="";
  if(!window.GORETROC_BACKEND?.ready){errorBox.textContent=window.GORETROC_BACKEND?.error||"Le service de connexion n’est pas disponible.";return;}
  if(!form.reportValidity())return;
  const f=new FormData(form);
  const email=String(f.get("email")||"").trim();
  const password=String(f.get("password")||"");
  const name=String(f.get("name")||"").trim();
  submit.disabled=true;submit.textContent=mode==="login"?"Connexion…":"Création du compte…";
  try{
   const backend=window.GORETROC_BACKEND;
   if(mode==="login") {
    if(typeof backend.login==="function") currentUser=await backend.login({email,password});
    else if(backend.account) {
     await backend.account.createEmailPasswordSession({email,password});
     currentUser=await backend.account.get();
    } else throw new Error("Service de connexion incomplet : rechargez l’application.");
   } else {
    if(typeof backend.register==="function") currentUser=await backend.register({name,email,password});
    else if(backend.account && window.Appwrite && window.Appwrite.ID) {
     await backend.account.create({userId:window.Appwrite.ID.unique(),email,password,name:name||"Membre"});
     await backend.account.createEmailPasswordSession({email,password});
     currentUser=await backend.account.get();
    } else throw new Error("Service d’inscription incomplet : la fonction register et le compte Appwrite sont absents.");
   }
   closeModal();updateAccountButton();await refreshListings();toast("Bienvenue sur GORETROC.");
  }catch(err){
   const msg=err&&err.message?err.message:"Authentification impossible.";
   errorBox.textContent=msg;
   submit.disabled=false;submit.textContent=mode==="login"?"Se connecter":"Créer mon compte";
  }
 };
 setMode("register");
}
function updateAccountButton(){
 const b=document.getElementById("profileBtn");
 if(b)b.textContent=currentUser?(currentUser.name||"M").slice(0,1).toUpperCase():"M";
}
function profile(){
 if(!currentUser){authModal();return;}
 openModal(`<div class="profile-panel"><div class="profile-avatar">${escapeHTML((currentUser.name||"M").slice(0,1).toUpperCase())}</div><span class="eyebrow">VOTRE ESPACE</span><h2 id="modalTitle">Mon profil</h2>
 <div class="profile-row"><span>Membre</span><strong>${escapeHTML(currentUser.name||"Membre")}</strong></div>
 <div class="profile-row"><span>E-mail</span><strong>${escapeHTML(currentUser.email||"")}</strong></div>
 <div class="profile-row"><span>Mes annonces affichées</span><strong>${listings.filter(x=>x.owner===currentUser.name).length}</strong></div>
 <div class="profile-row"><span>Mes favoris</span><strong>${favorites.length}</strong></div>
 <div class="form-actions"><button class="secondary-btn" id="logoutBtn">Se déconnecter</button></div></div>`);
 document.getElementById("logoutBtn").onclick=async()=>{try{await window.GORETROC_BACKEND.logout();currentUser=null;updateAccountButton();closeModal();toast("Déconnexion effectuée.");}catch(err){toast(err.message||"Déconnexion impossible.");}};
}

document.addEventListener("click",e=>{const fav=e.target.closest("[data-fav]");if(fav){e.stopPropagation();toggleFav(fav.dataset.fav);return}const card=e.target.closest(".listing-card");if(card)detail(card.dataset.id);const go=e.target.closest("[data-go]");if(go){const v=go.dataset.go;if(v==="publish")publish();else if(v==="messages")openMessages();else if(v==="profile")profile();else{currentView=v;activeCategory="Tout";render();if(v==="favorites")toast("Vos annonces sauvegardées")}}});
document.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;currentView="home";render()}));
document.getElementById("searchInput").addEventListener("input",e=>{searchTerm=e.target.value.toLowerCase().trim();currentView="home";render()});
document.getElementById("sortBtn").onclick=()=>{newestFirst=!newestFirst;document.getElementById("sortBtn").textContent=newestFirst?"Plus récents ↕":"Ordre initial ↕";render()};
document.getElementById("resetFilters").onclick=()=>{activeCategory="Tout";searchTerm="";document.getElementById("searchInput").value="";render()};
document.getElementById("closeModal").onclick=closeModal;modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.getElementById("locationBtn").onclick=()=>toast("Zone de démonstration : Aubervilliers");document.getElementById("profileBtn").onclick=profile;
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();document.getElementById("searchInput").focus()}if(e.key==="Escape")closeModal()});
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
render();
(async()=>{try{if(window.GORETROC_BACKEND?.ready){currentUser=await window.GORETROC_BACKEND.currentUser();updateAccountButton();await refreshListings();}else{toast("Service Appwrite non chargé.");}}catch(err){toast("Connexion Appwrite à vérifier : "+(err.message||"erreur réseau"));}})();
