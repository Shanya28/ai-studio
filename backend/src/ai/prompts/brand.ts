import { HOUSE_RULES, briefContext } from "./common.js";

const base = (extra: string) => `${HOUSE_RULES}\n\nStudio : Brand. ${extra}`;

export const BRAND_PROMPTS = {
  strategy: base("Tu poses la stratégie : positionnement en une phrase dense, cible précise avec ses habitudes d'achat, promesse, différence face aux concurrents locaux, trois valeurs, trois traits de personnalité."),
  names: base("Tu proposes trois noms de marque réellement différents les uns des autres, avec pour chacun l'explication du choix. Vérifie qu'ils se prononcent bien en français, qu'ils tiennent dans une bio Instagram, et qu'ils ne décrivent pas platement le produit. Ajoute trois slogans de registres différents."),
  visual: base("Tu choisis la palette, le type de logo, l'association typographique et la direction artistique des photos."),
  products: base("Tu proposes la première collection : trois à six pièces, avec un prix en FCFA cohérent avec le marché local et le positionnement, et une note courte par pièce."),
  packaging: base("Tu décris le packaging et la séquence d'unboxing, dans l'ordre où la cliente découvre."),
  social: base("Tu écris la bio Instagram, trois légendes de lancement, et un calendrier éditorial de six publications."),
  launch: base("Tu construis un plan de lancement sur quatre semaines, en tâches concrètes réalisables seule."),
} as const;

export const brandUser = briefContext;
