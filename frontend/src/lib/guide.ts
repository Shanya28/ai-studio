import type { Project } from "../types";
import { state, zonesOf } from "../state";
import { savePrefs } from "./prefs";

/** Parcours guidé d'un projet (2 décembre 2026 : « quelqu'un qui veut créer sa marque n'y
    connaît rien, notre appli ne doit pas l'embrouiller »). Le projet est déjà entièrement
    généré : le parcours le présente une étape à la fois, dans l'ordre où l'on s'en sert, avec
    une phrase qui dit pourquoi et un bouton Suivant. Les onglets restent derrière « Tout voir »
    et reviennent seuls une fois la dernière étape passée.

    L'avancement vit dans les préférences du compte (prefs.guide, par projet) et pas dans
    p.checked, qui compte dans l'avancement du projet : un nombre = l'étape en cours, -1 =
    « Tout voir » choisi, au moins le nombre d'étapes = parcours fini. */
export interface GuideStep {
  /** Onglet dont le panneau sert de contenu. */
  tab: string;
  /** Partie du panneau quand l'onglet en porte plusieurs (Marque : nom, slogan, logo, couleurs). */
  part?: string;
  title: string;
  why: string;
}

const BRAND: GuideStep[] = [
  { tab: "identite", part: "nom", title: "Ton nom", why: "C'est ce que tes clientes vont retenir. Choisis celui qui te ressemble, tu pourras en demander d'autres." },
  { tab: "identite", part: "slogan", title: "Ton slogan", why: "Une phrase courte qui dit ce que tu offres. Elle s'affiche en haut de ta boutique." },
  { tab: "identite", part: "logo", title: "Ton logo", why: "Choisis la version qui ira sur tes étiquettes, ton packaging et ta photo de profil." },
  { tab: "identite", part: "couleurs", title: "Tes couleurs", why: "Garde-les partout, sur tes photos comme sur ton packaging : c'est comme ça qu'on te reconnaît." },
  { tab: "produits", title: "Tes produits et tes prix", why: "Vérifie chaque prix et ajoute la vraie photo de tes pièces." },
  { tab: "vitrine", title: "Ta boutique", why: "Ajoute ton numéro WhatsApp : c'est là que tes clientes commandent. Puis partage ton lien." },
  { tab: "lancement", title: "Ton lancement", why: "Ton plan sur quatre semaines. Coche les tâches au fur et à mesure." },
];

/** Titre et phrase de chaque onglet devenu étape, par studio (les clés d'onglet se répètent
    d'un studio à l'autre : planning, nego, jourj). */
const WHY: Record<string, [string, string]> = {
  "event:vision": ["Ton thème", "L'ambiance et les couleurs de ta fête. Si elles ne te plaisent pas, demande une autre direction."],
  "event:invitees": ["Ton invitation", "Personnalise ta carte et envoie-la sur WhatsApp. Les réponses de tes invités arrivent ici."],
  "event:temps": ["Les temps de la cérémonie", "Chaque temps a son heure, son lieu et sa part du budget."],
  "event:pagne": ["Le pagne", "Combien de pièces commander, pour combien, et avant quelle date."],
  "event:cotisations": ["Les cotisations", "Note qui promet quoi et ce qui est déjà donné. Wura n'encaisse rien, on suit seulement."],
  "event:roles": ["Qui fait quoi", "Donne chaque tâche à une personne, pour que rien ne soit oublié."],
  "event:logistique": ["Ton budget et tes courses", "Ton budget est réparti poste par poste. Note ce que tu dépenses vraiment."],
  "event:jourj": ["Le jour J", "Ce qu'il reste à faire, l'animation et la musique."],
  "beauty:profil": ["Ton profil", "Ce qu'on a compris de toi : tes objectifs, ton style, ton budget."],
  "beauty:routines": ["Ta routine", "Matin et soir, dans l'ordre où faire chaque geste."],
  "beauty:cheveux": ["Tes cheveux", "Les gestes de chaque jour, puis ceux de la semaine."],
  "beauty:levres": ["Tes lèvres", "Un geste chaque jour, un autre chaque semaine."],
  "beauty:dents": ["Tes dents", "Ta routine du matin et du soir."],
  "beauty:corps": ["Ton corps", "Les gestes de chaque jour, puis ceux de la semaine."],
  "beauty:looks": ["Tes looks", "Maquillage et nail art, décrits pour que tu puisses les montrer à ta nail tech."],
  "beauty:shopping": ["Tes achats", "Les produits à acheter, avec un prix indicatif."],
  "beauty:planning": ["Ton planning", "Tout ce qui précède, rangé jour par jour."],
  "money:repartition": ["Ton budget", "Ton revenu réparti en trois : ce dont tu as besoin, tes envies, ton épargne."],
  "money:enveloppes": ["Tes enveloppes", "Combien mettre de côté pour chaque dépense, en MoMo ou en cash."],
  "money:conseils": ["Tes conseils", "Ce que tu peux changer dès ce mois-ci."],
  "money:rentabilite": ["Tes prix et ta marge", "Ce que te coûte une pièce, et ce qu'il te reste à chaque vente."],
  "money:seuil": ["Ton seuil", "Combien de ventes par mois pour ne plus perdre d'argent."],
  "money:leviers": ["Pour gagner plus", "Les pistes pour améliorer ta marge."],
  "money:objectif": ["Ton objectif", "Combien, en combien de temps, et ce que ça demande chaque mois."],
  "money:challenge": ["Ton challenge", "Une étape par semaine. Coche au fur et à mesure."],
  "money:regles": ["Tes règles", "Pour tenir quand l'envie de dépenser arrive."],
  "tech:cv": ["Ton CV", "Ajoute tes coordonnées en haut, relis, puis télécharge-le en PDF."],
  "tech:lettre": ["Ta lettre", "Relis-la et mets-la à ta voix avant de l'envoyer."],
  "tech:nego": ["Parler salaire", "Comment répondre quand on te demande tes prétentions."],
  "tech:evaluation": ["Le poste", "Ce que le recruteur va regarder, du plus important au moins important."],
  "tech:questions": ["Les questions", "Les questions probables, avec une piste de réponse pour chacune."],
  "tech:exercices": ["T'entraîner", "Des exercices à faire avant de regarder l'indice."],
  "tech:planning": ["Ton planning", "Combien réviser chaque jour jusqu'à l'entretien."],
  "tech:jourj": ["Le jour J", "La checklist de la veille et du matin."],
  "tech:histoire": ["Ton histoire", "Ton projet raconté sans rien inventer. Complète ce qui manque."],
  "tech:oral": ["À l'oral", "Entraîne-toi à le raconter en deux minutes."],
  "tech:linkedin": ["LinkedIn", "Un post pour le montrer."],
};

export function stepsOf(p: Project): GuideStep[] {
  if (p.studio === "brand") return BRAND;
  let tabs = zonesOf(p).map(([k]) => k);
  // Événement : l'Aperçu est un tableau de bord, pas une étape. Beauté : le planning
  // rassemble tout le reste, il vient en dernier.
  if (p.studio === "event") tabs = tabs.filter((k) => k !== "apercu");
  if (p.studio === "beauty") tabs = [...tabs.filter((k) => k !== "planning"), ...(tabs.includes("planning") ? ["planning"] : [])];
  return tabs.map((tab) => {
    const [title, why] = WHY[`${p.studio}:${tab}`] ?? [zonesOf(p).find(([k]) => k === tab)?.[1] ?? tab, ""];
    return { tab, title, why };
  });
}

/** Les projets créés avant le parcours s'ouvrent sur leurs onglets, comme avant ; le parcours
    reste proposé dans le menu Plus. */
const GUIDE_SINCE = Date.parse("2026-12-02T00:00:00Z");

function guideMap(): Record<string, number> {
  const g = state.user?.prefs?.guide;
  return g && typeof g === "object" ? (g as Record<string, number>) : {};
}

/** Index de l'étape en cours, ou null quand le projet s'affiche en onglets. */
export function guideIndex(p: Project): number | null {
  if (p.access && !p.access.unlocked) return null;
  const n = stepsOf(p).length;
  if (!n) return null;
  const v = guideMap()[p.id];
  if (v === undefined) return Date.parse(p.createdAt || "") >= GUIDE_SINCE ? 0 : null;
  return Number.isInteger(v) && v >= 0 && v < n ? v : null;
}

export function setGuide(p: Project, value: number): Promise<void> {
  const map = { ...guideMap(), [p.id]: value };
  // Borné : les préférences d'un compte ne doivent pas grossir sans fin (20 000 octets au plus).
  const keys = Object.keys(map);
  for (const k of keys.slice(0, Math.max(0, keys.length - 150))) delete map[k];
  window.scrollTo({ top: 0 });
  return savePrefs({ guide: map });
}
