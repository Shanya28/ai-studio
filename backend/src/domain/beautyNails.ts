/** Forme et longueur des ongles de l'utilisatrice, choisies au wizard Beauty (étape
    "Ongles", affichée seulement avec le focus "ongles"). Miroir de
    frontend/src/lib/palettes.ts NAIL_SHAPE_OPTIONS : les ids partent tels quels en overrides.
    `words` sert au prompt photo (ai/images.ts, nailPrompt) : la photo montre SES ongles,
    pas des ongles en amande par défaut. */
export type NailShape = "courts" | "amande" | "carres" | "longs";

export const NAIL_SHAPES: { id: NailShape; label: string; words: string }[] = [
  { id: "courts", label: "Courts et naturels", words: "ongles courts et naturels" },
  { id: "amande", label: "En amande", words: "ongles mi-longs en amande" },
  { id: "carres", label: "Carrés", words: "ongles carrés" },
  { id: "longs", label: "Longs", words: "ongles longs effilés" },
];

/** Une valeur hors liste (client modifié, ancien projet) devient null plutôt que de
    traverser jusqu'au prompt. */
export function parseNailShape(v: unknown): NailShape | null {
  return NAIL_SHAPES.some((s) => s.id === v) ? (v as NailShape) : null;
}

export const nailShapeWords = (shape: NailShape | null) =>
  NAIL_SHAPES.find((s) => s.id === shape)?.words ?? "ongles soignés";

/** Envie de nail art en texte libre ("style soleil", "quelque chose de discret avec un peu
    de doré"), bornée pour ne pas gonfler le contexte de tous les modules Beauty. */
export function parseNailWish(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/\s+/g, " ").slice(0, 300);
  return t.length ? t : null;
}
