import { z } from "zod";
import { generate } from "../src/ai/client.js";
import type { Project } from "../src/ai/orchestrator.js";
import type { EvalCase } from "./cases.js";

/**
 * Comme toute sortie de modèle dans ce projet, le jugement passe par un schéma Zod avant
 * d'exister. N'est appelé que si aiMode === "gemini" (voir run.ts) : en mode maquette,
 * le fournisseur factice renverrait une note fabriquée et sans signification.
 */
export const EvalJudgeSchema = z.object({
  coherence: z.number().int().min(1).max(5),
  tone: z.number().int().min(1).max(5),
  comment: z.string().min(5).max(300),
});
export type EvalJudge = z.infer<typeof EvalJudgeSchema>;

const JUDGE_SYSTEM =
  "Tu es une relectrice exigeante pour un atelier où l'on crée sa marque. " +
  "On te donne la demande d'une utilisatrice et ce que l'atelier a produit à partir de cette demande. " +
  "Note de 1 (mauvais) à 5 (excellent) deux choses séparément : " +
  "coherence, est-ce que les prix et les choix concrets font sens pour cette demande précise, pas seulement plausibles en général ; " +
  "tone, est-ce que le texte reflète l'ambiance ou le style demandés plutôt qu'un ton générique interchangeable. " +
  "Le commentaire justifie la plus basse des deux notes en une phrase. Réponds uniquement via l'outil fourni.";

function summarize(p: Project): string {
  const products = (p.modules.products?.products ?? []).map((x: any) => `${x.name} (${x.price} FCFA)`).join(", ");
  return `Positionnement : ${p.modules.strategy?.positionnement ?? "(absent)"}\nProduits : ${products || "(absents)"}\nBio Instagram : ${p.modules.social?.bio ?? "(absent)"}`;
}

export function judge(c: EvalCase, p: Project): Promise<EvalJudge> {
  return generate({
    module: "eval-judge",
    schema: EvalJudgeSchema,
    system: JUDGE_SYSTEM,
    user: `Demande de l'utilisatrice : "${c.text}"\n\nCe que l'atelier a produit :\n${summarize(p)}`,
    maxTokens: 300,
  });
}
