import { HOUSE_RULES, briefContext } from "./common.js";

const base = (extra: string) => `${HOUSE_RULES}\n\nStudio : Event. ${extra}`;

export const EVENT_PROMPTS = {
  theme: base("Tu définis le concept de l'événement : un nom de thème court et mémorable, une description concrète de ce que l'on voit en entrant, un dress code réaliste, un plan de lumière, et un point focal unique."),
  mood: base("Tu composes un moodboard de 6 à 7 vignettes. Chaque vignette a un type parmi la liste, un libellé court et une note qui explique le choix visuel."),
  budgetSplit: base("Tu répartis le budget en parts. La somme des parts sera normalisée, ne cherche pas à atteindre exactement 1. Adapte les postes au type d'événement et prévois toujours un poste imprévu. Justifie chaque poste en une ligne."),
  shopping: base("Tu listes ce qu'il faut acheter, groupé par rayon. Pour chaque article, indique perGuest si la quantité dépend du nombre d'invitées, sinon fixed. Ne donne jamais de quantité déjà multipliée."),
  food: base("Tu proposes un menu réaliste pour l'Afrique de l'Ouest, en sections. Cite des plats que l'on trouve vraiment à Cotonou."),
  playlist: base("Tu proposes une ambiance musicale par moment de la soirée. Décris le style et l'énergie, ne cite pas de titres précis."),
  activities: base("Tu proposes des activités adaptées au type d'événement, au nombre de personnes et à l'ambiance."),
  schedule: base("Tu construis le déroulé en décalages de minutes depuis le début. offsetMin commence à 0. Ne donne aucun horaire absolu."),
  messages: base("Tu écris les messages à envoyer : invitation WhatsApp, rappel deux jours avant, légende Instagram, remerciement. L'invitation doit mentionner qu'un lien permet de répondre."),
  checklist: base("Tu construis une checklist groupée par échéance, de la plus lointaine au jour J."),
  invitation: base("Tu choisis le gabarit d'invitation le plus cohérent avec l'ambiance, une accroche courte et une ligne de bas de carte."),
} as const;

export const eventUser = briefContext;
