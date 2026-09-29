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
  "Tu es une relectrice exigeante pour un atelier de planification d'événements, de marques et de routines beauté. " +
  "On te donne la demande d'une utilisatrice et ce que l'atelier a produit à partir de cette demande. " +
  "Note de 1 (mauvais) à 5 (excellent) deux choses séparément : " +
  "coherence, est-ce que le budget et les choix concrets font sens pour cette demande précise, pas seulement plausibles en général ; " +
  "tone, est-ce que le texte reflète l'ambiance ou le style demandés plutôt qu'un ton générique interchangeable. " +
  "Le commentaire justifie la plus basse des deux notes en une phrase. Réponds uniquement via l'outil fourni.";

function summarize(p: Project): string {
  if (p.studio === "brand") {
    const s = p.modules.strategy, social = p.modules.social;
    return `Positionnement : ${s?.positionnement ?? "(absent)"}\nBio Instagram : ${social?.bio ?? "(absent)"}`;
  }
  if (p.studio === "tech" && p.type === "candidature") {
    return `Profil du CV : ${p.modules.cv?.profil ?? "(absent)"}\nLettre : ${(p.modules.lettre?.paragraphes ?? []).join(" ") || "(absent)"}`;
  }
  if (p.studio === "tech") {
    return p.type === "etude-de-cas"
      ? `Étude de cas : ${p.modules.story?.probleme ?? "(absent)"}\nPitch : ${(p.modules.pitch?.parts ?? []).map((x: any) => x.script).join(" ") || "(absent)"}`
      : `Compétences évaluées : ${(p.modules.skills?.skills ?? []).map((s: any) => s.name).join(", ") || "(absent)"}\nPremière piste de réponse : ${p.modules.questions?.questions?.[0]?.piste ?? "(absent)"}`;
  }
  if (p.studio === "beauty") {
    const prof = p.modules.profile;
    const firstStepOf = (mod: any, key: string) => mod?.[key]?.[0]?.step;
    const highlight = firstStepOf(p.modules.routine, "matin") ?? firstStepOf(p.modules.lipsCare, "daily")
      ?? firstStepOf(p.modules.oralCare, "matin") ?? firstStepOf(p.modules.bodyCare, "daily")
      ?? p.modules.selfCare?.rituals?.[0]?.step ?? "(absent)";
    return `Style retenu : ${prof?.style ?? "(absent)"}\nPremière étape générée : ${highlight}`;
  }
  const theme = p.modules.theme, messages = p.modules.messages;
  return `Concept : ${theme?.concept ?? "(absent)"}\nMessage d'invitation : ${messages?.whatsapp ?? "(absent)"}`;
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
