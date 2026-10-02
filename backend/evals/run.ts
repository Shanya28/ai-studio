import { createProject } from "../src/ai/orchestrator.js";
import { aiMode } from "../src/env.js";
import { CASES } from "./cases.js";
import { budgetGuardrails, ceremonyGuardrails, pagneScalingGuardrail, brandGuardrails, beautyGuardrails, techGuardrails, beautyCatalogGuardrails, quantityScalingGuardrail, toneHints, type GuardrailResult } from "./guardrails.js";
import { judge } from "./judge.js";

function summarizeText(p: Awaited<ReturnType<typeof createProject>>): string {
  if (p.studio === "brand") return `${p.modules.strategy?.positionnement ?? ""} ${p.modules.social?.bio ?? ""}`;
  if (p.studio === "tech" && p.type === "candidature") return `${p.modules.cv?.profil ?? ""} ${(p.modules.cv?.experiences ?? []).flatMap((e: any) => e.missions).join(" ")} ${(p.modules.lettre?.paragraphes ?? []).join(" ")}`;
  if (p.studio === "tech") return p.type === "etude-de-cas"
    ? `${p.modules.story?.probleme ?? ""} ${p.modules.story?.role ?? ""} ${p.modules.linkedin?.post ?? ""}`
    : `${(p.modules.skills?.skills ?? []).map((s: any) => s.name).join(" ")} ${(p.modules.questions?.questions ?? []).map((q: any) => q.piste).join(" ")}`;
  if (p.studio === "beauty") return [
    p.modules.profile?.style, p.modules.profile?.peau,
    p.modules.routine?.matin?.map((s: any) => s.step).join(" "),
    p.modules.hairCare?.daily?.map((s: any) => s.step).join(" "),
    p.modules.lipsCare?.daily?.map((s: any) => s.step).join(" "),
    p.modules.oralCare?.matin?.map((s: any) => s.step).join(" "),
    p.modules.bodyCare?.daily?.map((s: any) => s.step).join(" "),
    p.modules.selfCare?.rituals?.map((s: any) => s.step).join(" "),
  ].filter(Boolean).join(" ");
  return `${p.modules.theme?.concept ?? ""} ${p.modules.messages?.whatsapp ?? ""}`;
}

function report(results: GuardrailResult[]): number {
  for (const r of results) console.log(`  ${r.pass ? "✔" : "✘"} ${r.name}${r.detail ? " : " + r.detail : ""}`);
  return results.filter((r) => !r.pass).length;
}

async function main() {
  console.log(`Mode IA : ${aiMode}${aiMode === "mock" ? " (les notes de pertinence coherence/tone sont ignorées, seuls les garde-fous déterministes tournent)" : ""}\n`);
  let failures = 0;

  console.log("=== catalogue Beauty : qualité des données curées ===");
  failures += report(beautyCatalogGuardrails());
  console.log("");

  for (const c of CASES) {
    console.log(`=== ${c.id} : "${c.text}" ===`);
    const p = await createProject("eval", c.text, c.overrides);

    const results = c.studio === "brand" ? brandGuardrails(p) : c.studio === "beauty" ? beautyGuardrails(p) : c.studio === "tech" ? techGuardrails(p) : budgetGuardrails(p);
    if (c.studio === "event") {
      // Mêmes choix du wizard (type, temps de cérémonie), seul le nombre d'invitées change.
      const bigger = await createProject("eval", c.text, { ...c.overrides, guests: Math.max(30, (p.guests ?? 15) * 3) });
      results.push(...quantityScalingGuardrail(p, bigger));
      if (p.ceremony) results.push(...ceremonyGuardrails(p), ...pagneScalingGuardrail(p, bigger));
    }
    failures += report(results);

    const hints = toneHints(summarizeText(p), c.expectVibeHints);
    console.log(`  ~ indices de ton trouvés dans le texte : ${hints.found.length ? hints.found.join(", ") : "aucun (indicatif seulement, ne fait pas échouer l'évaluation)"}`);

    if (aiMode === "gemini") {
      const score = await judge(c, p);
      console.log(`  ~ jugement du modèle : cohérence ${score.coherence}/5, ton ${score.tone}/5 : ${score.comment}`);
    } else {
      console.log("  ~ jugement du modèle : ignoré (pas de clé GEMINI_API_KEY)");
    }
    console.log("");
  }

  console.log(failures === 0 ? "Tous les garde-fous déterministes passent." : `${failures} garde-fou(s) déterministe(s) en échec.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Le jeu d'évaluations a échoué :", err);
  process.exit(1);
});
