import type { Palette, PaletteKey, TypeDef } from "../types";

export const PALETTES: Record<PaletteKey, Palette> = {
  "rose-argent": { name: "Rose poudré & argent", c: ["#F3DDD8", "#D9A7A0", "#B9837A", "#C9CBD1", "#5B4145"] },
  "rose-or": { name: "Blush & or", c: ["#F6E3DA", "#E8C9B4", "#C79A6B", "#B9837A", "#4A3236"] },
  "sauge": { name: "Sauge & crème", c: ["#E9EDE4", "#C5D0BE", "#9BAE92", "#E6D9C9", "#3F4A3D"] },
  "bordeaux": { name: "Bordeaux & champagne", c: ["#F2E4DC", "#D9BFA7", "#A6555E", "#7B2F3B", "#331C21"] },
  "lavande": { name: "Lavande & perle", c: ["#EDE7F2", "#D3C6E3", "#A895C4", "#EFE3D8", "#3C3245"] },
};

export const fcfa = (n: number | null | undefined): string =>
  new Intl.NumberFormat("fr-FR").format(Math.round((n || 0) / 500) * 500) + " FCFA";

/** Prix exact (offre Créatrice, projet à l'unité) : jamais arrondi au multiple de 500 comme fcfa(),
    qui est fait pour des prix conseillés, pas pour un montant contractuel comme 4 900 FCFA. */
export const priceFcfa = (n: number): string => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;

export const BRAND_TYPES: TypeDef[] = [
  { id: "bijoux", label: "Bijoux", hint: "colliers, bagues" },
  { id: "mode", label: "Mode", hint: "vêtements, accessoires" },
  { id: "beaute", label: "Beauté", hint: "soins, maquillage" },
  { id: "food", label: "Food", hint: "pâtisserie, traiteur" },
  { id: "deco", label: "Déco", hint: "bougies, objets" },
  { id: "digital", label: "Digital", hint: "contenu, service" },
];
/** Ce que vend la marque, en un mot ; « Marque » si le type n'est pas dans la liste. */
export const typeLabel = (type: string | null | undefined): string => BRAND_TYPES.find((t) => t.id === type)?.label ?? "Marque";

/** Un module = un appel côté serveur (backend/src/ai/orchestrator.ts, specsFor()).
    Le nom (première valeur) doit correspondre exactement au nom d'événement NDJSON
    envoyé par /projects/stream, pour que l'écran de génération coche le bon module. */
export const MODULES: [string, string][] = [
  ["strategy", "Positionnement"], ["names", "Noms"], ["visual", "Visuel"],
  ["products", "Produits"], ["packaging", "Packaging"], ["social", "Instagram"],
  ["launch", "Lancement"], ["images", "Photos"],
];

/** Espace de gestion : les retours et les coûts d'avant le 29 décembre 2026 portent encore le nom
    d'un des quatre studios supprimés. */
export const studioLabel = (id: string): string => (id === "brand" ? "Marque" : "Anciens studios");
