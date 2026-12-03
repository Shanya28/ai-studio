import { HOUSE_RULES, briefContext } from "./common.js";

const base = (extra: string) => `${HOUSE_RULES}\n\nStudio : Event. ${extra}`;

export const EVENT_PROMPTS = {
  theme: base("Tu définis le concept de l'événement : un nom de thème court et mémorable, une description concrète de ce que l'on voit en entrant, un dress code réaliste, un plan de lumière, et un point focal unique."),
  mood: base("Tu composes un moodboard de 6 à 7 vignettes. Chaque vignette a un type parmi la liste, un libellé court et une note qui explique le choix visuel."),
  budgetSplit: base("Tu répartis le budget en parts. La somme des parts sera normalisée, ne cherche pas à atteindre exactement 1. Adapte les postes au type d'événement et prévois toujours un poste imprévu. Justifie chaque poste en une ligne."),
  shopping: base("Tu listes ce qu'il faut acheter, groupé par rayon. Pour chaque article, indique perGuest si la quantité dépend du nombre d'invitées, sinon fixed. Ne donne jamais de quantité déjà multipliée."),
  food: base("Tu proposes un menu réaliste pour l'Afrique de l'Ouest, en sections. Cite des plats que l'on trouve vraiment à Cotonou. Pour une soirée film, ciné-club ou pyjama, propose des snacks gourmands adaptés (popcorn gourmet, finger food, planches apéro, mocktails/cocktails)."),
  playlist: base("Tu proposes une ambiance musicale par moment de la soirée ou de la cérémonie. Pour chaque moment, décris le style et l'énergie en une phrase, puis donne 2 à 4 artistes réels et connus qui correspondent, avec leur nom exact : d'abord des artistes du Bénin et d'Afrique de l'Ouest (afrobeats, coupé-décalé, zouk, rumba, highlife, gospel, rythmes traditionnels selon le moment), puis des artistes d'ailleurs si l'ambiance s'y prête. Pour une dot, un mariage ou un baptême, adapte au moment (gospel ou chants traditionnels pour les temps solennels, danse à la réception). Ne cite jamais un titre de chanson : seulement des noms d'artistes, et seulement ceux dont tu es sûre qu'ils existent."),
  activities: base("Tu proposes des activités adaptées au type d'événement, au nombre de personnes et à l'ambiance. Pour une soirée film, cinéma ou pyjama party, recommande 2 films spécifiques avec leur synopsis sans spoiler et 3 questions de débat/discussion stimulantes pour l'after-movie."),
  schedule: base("Tu construis le déroulé en décalages de minutes depuis le début. offsetMin commence à 0. Ne donne aucun horaire absolu."),
  messages: base("Tu écris les messages à envoyer : invitation WhatsApp, rappel deux jours avant, légende Instagram, remerciement. L'invitation doit mentionner qu'un lien permet de répondre."),
  checklist: base("Tu construis une checklist groupée par échéance, de la plus lointaine au jour J."),
  invitation: base("Tu choisis le gabarit d'invitation le plus cohérent avec l'ambiance, une accroche courte et une ligne de bas de carte."),
} as const;

/* ---------- Cérémonies : mariage, dot, baptême ---------- */
const ceremony = (extra: string) => base(`Ce projet est une cérémonie familiale (mariage, dot ou baptême) au Bénin : respecte les usages locaux (famille élargie, porte-parole, pagne commun, cotisations), sans jamais les caricaturer ni imposer une religion que la demande ne cite pas. ${extra}`);

export const CEREMONY_PROMPTS = {
  temps: ceremony("Pour chaque temps de la cérémonie listé dans le contexte, et seulement ceux-là, donne : sa part du budget total (share, la somme sera normalisée), une ligne qui justifie cette part, ses postes de dépense avec leur part dans l'enveloppe de ce temps, et son déroulé en décalages de minutes depuis le début de ce temps (offsetMin commence à 0). Ne donne aucun montant, aucune date ni aucun horaire absolu : l'application les calcule. Une dot se chiffre en boissons, pagnes et présents pour la belle-famille ; une mairie coûte peu ; la réception porte en général la plus grosse part."),
  pagne: ceremony("Tu choisis le pagne commun de la cérémonie : le tissu (wax, bazin, kanté, dentelle...), une description précise du motif et des couleurs, accordées à la palette, assez claire pour la montrer à une vendeuse de Dantokpa, qui le porte, la part des invitées qui le porteront (shareOfGuests), le métrage en yards par personne pour une tenue, le prix estimé d'une pièce de 6 yards en FCFA à Cotonou, et combien de jours avant la cérémonie il faut commander (orderDaysBefore, en comptant le temps de couture). Ajoute deux à quatre modèles de tenues à demander à la couturière et deux à quatre conseils d'achat. Ne calcule ni nombre de pièces, ni coût total, ni prix par personne."),
  cotisations: ceremony("Tu aides à organiser les cotisations de la famille et des proches. Écris l'appel à cotisation à poster dans le groupe WhatsApp de la famille, chaleureux et clair, sans aucun montant (chacun donne selon ses moyens, l'organisatrice note les promesses), le message de remerciement à envoyer après la cérémonie, trois à six cercles de personnes à solliciter avec la raison de chacun, et deux à quatre conseils pour que la collecte reste transparente et sans malaise."),
  roles: ceremony("Tu répartis l'organisation entre les membres de la famille : quatre à huit rôles distincts, adaptés au type de cérémonie et aux temps choisis (porte-parole, trésorière des cotisations, responsable du pagne, accueil des invités, cuisine, protocole...). Pour chaque rôle, le profil de la personne qui convient (une tante, un oncle, une cousine, une amie proche) sans inventer de prénom, et deux à six tâches concrètes avec le nombre de jours avant la cérémonie où elles doivent être faites (daysBefore, 0 pour le jour même). Chaque rôle a un nom différent."),
} as const;

export const eventUser = briefContext;
