// Textes légaux GORETROC. Version liée à TERMS_VERSION (src/lib/supabase.ts).
export const EDITRICE = 'Malika Ben Alia';
export const CONTACT_EMAIL = 'troc-france@outlook.fr'; // à remplacer par une adresse GORETROC si tu en crées une
export const MAJ = '21 décembre 2026';

export type Section = { titre: string; texte: string };

export const CGU: Section[] = [
  { titre: '1. Objet', texte: "GORETROC est une application gratuite qui permet aux particuliers et aux professionnels de publier des annonces pour donner, échanger des objets ou proposer des services près de chez eux. Les présentes conditions générales d'utilisation (CGU) encadrent l'utilisation de l'application. Créer un compte vaut acceptation de ces CGU." },
  { titre: '2. Éditrice et contact', texte: `L'application est éditée par ${EDITRICE}. Contact : ${CONTACT_EMAIL}.` },
  { titre: '3. Inscription', texte: "Il faut avoir 18 ans ou plus pour créer un compte. Tu t'engages à fournir une adresse e-mail valide, à garder ton mot de passe secret et à ne créer qu'un seul compte. Ton pseudo est visible des autres membres." },
  { titre: '4. Annonces', texte: "Tu es seul responsable de tes annonces, qui doivent être exactes et légales. Sont interdits notamment : les objets illégaux, dangereux, volés ou contrefaits, les armes, les médicaments, l'alcool, le tabac, les animaux, les contenus sexuels, violents, haineux ou discriminatoires, et toute annonce trompeuse. Une annonce peut être masquée ou supprimée si elle ne respecte pas ces règles." },
  { titre: '5. Tolérance zéro', texte: "GORETROC n'accepte aucun contenu choquant ni aucun comportement abusif (insultes, harcèlement, menaces, arnaques). Chaque membre peut signaler une annonce ou un membre et bloquer un membre. Les signalements sont examinés sous 24 heures : le contenu en cause est retiré et son auteur peut être exclu. Une annonce signalée par plusieurs membres est masquée automatiquement en attendant l'examen." },
  { titre: '6. Échanges entre membres', texte: "Les dons, trocs et services se font directement entre membres. GORETROC n'est pas partie aux échanges, ne vérifie pas les objets et ne garantit ni leur état ni le comportement des membres. Pour ta sécurité, privilégie les rencontres dans un lieu public et ne communique jamais tes coordonnées bancaires." },
  { titre: '7. Soutien volontaire', texte: "L'application est gratuite. Une possibilité de soutenir GORETROC par un don volontaire pourra être proposée. Un don ne donne accès à aucun avantage et n'est pas remboursable, sauf obligation légale." },
  { titre: '8. Suppression du compte', texte: "Tu peux supprimer ton compte à tout moment depuis Profil, « Supprimer mon compte ». Tes annonces, photos, favoris et messages GORETROC sont alors effacés." },
  { titre: '9. Responsabilité', texte: "GORETROC fait de son mieux pour que l'application fonctionne correctement, sans pouvoir garantir une disponibilité permanente. Sa responsabilité ne peut pas être engagée pour les échanges réalisés entre membres." },
  { titre: '10. Modification des CGU', texte: "Les CGU peuvent évoluer. En cas de changement important, tu devras les accepter à nouveau pour continuer à utiliser l'application." },
  { titre: '11. Droit applicable', texte: "Les présentes CGU sont soumises au droit français. En cas de litige, une solution amiable sera recherchée avant toute action. Tu peux aussi recourir gratuitement à un médiateur de la consommation." },
];

export const CONFIDENTIALITE: Section[] = [
  { titre: 'Responsable du traitement', texte: `${EDITRICE}, éditrice de GORETROC. Contact : ${CONTACT_EMAIL}.` },
  { titre: 'Données collectées', texte: "Adresse e-mail et mot de passe (chiffré), pseudo, type de compte, ville et code postal de tes annonces, contenu des annonces et leurs photos, messages échangés, favoris, membres bloqués, signalements, et, si tu les acceptes, un jeton de notification et ta position approximative pour la recherche autour de toi." },
  { titre: 'Pourquoi', texte: "Faire fonctionner ton compte et tes annonces, permettre les échanges entre membres, assurer la sécurité (signalements, blocages, modération) et t'envoyer les notifications que tu as choisies. Aucune donnée n'est vendue ni utilisée pour de la publicité." },
  { titre: 'Hébergement', texte: "Les données sont hébergées par Supabase dans l'Union européenne (Irlande). GORETROC partage cette infrastructure avec l'application Échangeo, de la même éditrice : un même e-mail et un même mot de passe peuvent servir aux deux applications, mais les annonces, messages et profils GORETROC sont stockés séparément." },
  { titre: 'Durée de conservation', texte: "Tant que ton compte existe. À la suppression du compte, tes données GORETROC sont effacées immédiatement. Les signalements peuvent être conservés de façon anonymisée pour la sécurité des membres." },
  { titre: 'Tes droits', texte: `Tu peux accéder à tes données, les corriger, les effacer, t'opposer à leur traitement ou demander leur portabilité en écrivant à ${CONTACT_EMAIL}. Tu peux aussi saisir la CNIL (cnil.fr).` },
];
