import { z } from "zod";

/* =========================================================================
   Contrats de données. Toute sortie de modèle passe par ici avant d'exister.
   Si la validation échoue, la réponse est rejetée puis réparée, jamais affichée.
   ========================================================================= */

export const PaletteKey = z.enum(["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"]);

/* ---------- 1. Lecture de la demande (remplace les expressions régulières) ---------- */
export const BriefSchema = z.object({
  type: z.string().min(2).max(40),
  title: z.string().min(2).max(60),
  palette: PaletteKey,
  vibe: z.string().min(3).max(40),
  place: z.string().max(80).nullable(),
  missing: z.array(z.string()).max(6),
});
export type Brief = z.infer<typeof BriefSchema>;

/* ---------- 2. Modules ---------- */
export const BrandStrategySchema = z.object({
  positionnement: z.string().min(40).max(400),
  cible: z.string().max(300),
  promesse: z.string().max(200),
  differenciation: z.string().max(200),
  valeurs: z.array(z.string().max(30)).length(3),
  personnalite: z.array(z.string().max(20)).length(3),
});
export const BrandNamesSchema = z.object({
  names: z.array(z.object({ name: z.string().min(2).max(30), why: z.string().max(160) })).length(3),
  taglines: z.array(z.string().max(60)).length(3),
});
export const BrandVisualSchema = z.object({
  palette: PaletteKey,
  logo: z.enum(["wordmark", "monogramme", "embleme"]),
  typo: z.array(z.string().max(120)).length(2),
  direction: z.string().max(300),
});
export const BrandProductsSchema = z.object({
  products: z.array(z.object({
    name: z.string().max(40),
    price: z.number().int().min(500).max(5000000),
    note: z.string().max(120),
  })).min(3).max(6),
});
export const BrandPackagingSchema = z.object({
  items: z.array(z.object({ name: z.string().max(30), detail: z.string().max(140) })).min(3).max(5),
  unboxing: z.array(z.string().max(80)).min(3).max(6),
});
export const BrandSocialSchema = z.object({
  bio: z.string().max(300),
  captions: z.array(z.string().max(400)).length(3),
  calendar: z.array(z.object({ day: z.string().max(20), idea: z.string().max(120) })).min(5).max(8),
});
export const BrandLaunchSchema = z.object({
  groups: z.array(z.object({ group: z.string().max(40), items: z.array(z.string().max(80)).min(2).max(8) })).min(3).max(5),
});

/* ---------- 3. Assistant : le modèle renvoie des opérations, pas du texte ---------- */
export const PatchOpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("setPalette"), value: PaletteKey }),
  z.object({ op: z.literal("scalePrices"), factor: z.number().min(0.2).max(3) }),
  z.object({ op: z.literal("setTitle"), value: z.string().min(2).max(60) }),
  z.object({ op: z.literal("setLogo"), value: z.enum(["wordmark", "monogramme", "embleme"]) }),
  z.object({ op: z.literal("regenerate"), module: z.string().max(30) }),
]);
export const AssistantSchema = z.object({
  reply: z.string().min(3).max(240),
  focus: z.string().max(20).nullable(),
  ops: z.array(PatchOpSchema).max(6),
});
export type AssistantOut = z.infer<typeof AssistantSchema>;
export type PatchOp = z.infer<typeof PatchOpSchema>;
