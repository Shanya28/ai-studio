import { createProject } from "../src/ai/orchestrator.js";
import { aiMode } from "../src/env.js";
import { CASES } from "./cases.js";
import { brandGuardrails, toneHints, type GuardrailResult } from "./guardrails.js";
import { judge } from "./judge.js";

const summarizeText = (p: Awaited<ReturnType<typeof createProject>>) => `${p.modules.strategy?.positionnement ?? ""} ${p.modules.social?.bio ?? ""}`;

function report(results: GuardrailResult[]): number {
  for (const r of results) console.log(`  ${r.pass ? "✔" : "✘"} ${r.name}${r.detail ? " : " + r.detail : ""}`);
  return results.filter((r) => !r.pass).length;
}

async function main() {
  console.log(`Mode IA : ${aiMode}${aiMode === "mock" ? " (les notes de pertinence coherence/tone sont ignorées, seuls les garde-fous déterministes tournent)" : ""}\n`);
  let failures = 0;

  for (const c of CASES) {
    console.log(`=== ${c.id} : "${c.text}" ===`);
    const p = await createProject("eval", c.text);
    failures += report(brandGuardrails(p));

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
