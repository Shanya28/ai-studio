import type { Project } from "../types";
import { state } from "../state";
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
  /** Grande partie du parcours (« Ton identité », « Vendre »...). */
  group: string;
}

export const STEPS: GuideStep[] = [
  { tab: "identite", part: "nom", group: "Ton identité", title: "Ton nom", why: "C'est ce que tes clientes vont retenir. Choisis celui qui te ressemble, tu pourras en demander d'autres." },
  { tab: "identite", part: "slogan", group: "Ton identité", title: "Ton slogan", why: "Une phrase courte qui dit ce que tu offres. Celui que tu choisis s'affiche en haut de ta boutique." },
  { tab: "identite", part: "logo", group: "Ton identité", title: "Ton logo", why: "Choisis la version qui ira sur tes étiquettes, ton packaging et ta photo de profil." },
  { tab: "identite", part: "couleurs", group: "Ton identité", title: "Tes couleurs", why: "Garde-les partout, sur tes photos comme sur ton packaging : c'est comme ça qu'on te reconnaît." },
  { tab: "produits", group: "Vendre", title: "Tes produits et tes prix", why: "Vérifie chaque prix et ajoute la vraie photo de tes pièces." },
  { tab: "vitrine", group: "Vendre", title: "Ta boutique", why: "Ajoute ton numéro WhatsApp : c'est là que tes clientes commandent. Choisis son allure, puis partage ton lien." },
  { tab: "lancement", group: "Lancer", title: "Ton lancement", why: "Ton plan sur quatre semaines. Coche les tâches au fur et à mesure." },
];

export interface GuidePart { name: string; first: number; count: number }

/** Les parties du parcours, dans l'ordre, avec l'index de leur première étape. */
export function partsOf(steps: GuideStep[]): GuidePart[] {
  const parts: GuidePart[] = [];
  steps.forEach((s, i) => {
    const last = parts[parts.length - 1];
    if (last && last.name === s.group) last.count++;
    else parts.push({ name: s.group, first: i, count: 1 });
  });
  return parts;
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
  const n = STEPS.length;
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
