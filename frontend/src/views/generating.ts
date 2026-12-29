import { MODULES } from "../lib/palettes";
import { state, esc } from "../state";
import { Side } from "./side";

/** Trois grandes étapes, chacune faite de vrais modules : aucune ne passe à « faite » avant que
    tous les siens soient arrivés (événements NDJSON de /projects/stream, voir create.ts). */
const PHASES: { label: string; keys: string[] }[] = [
  { label: "Trouver ton nom et ton style", keys: ["strategy", "names", "visual"] },
  { label: "Composer ta collection et ton packaging", keys: ["products", "packaging"] },
  { label: "Préparer ton lancement et tes photos", keys: ["social", "launch", "images"] },
];

/** Pas d'animation chronométrée : l'écran reflète ce que le serveur vient d'envoyer. Une seule
    ligne d'étape (la première pas encore finie) et une seule barre (retour du 2 décembre 2026). */
export function Generating(): string {
  const done = MODULES.filter(([key]) => state.genStatus[key]).length, total = MODULES.length;
  const now = !state.briefReceived ? "Comprendre ton idée"
    : PHASES.find((ph) => !ph.keys.every((k) => state.genStatus[k]))?.label ?? "Dernières touches";

  return `<div class="shell">${Side("dashboard")}<main class="main"><div class="gen-wrap gen-simple">
    <img class="gen-mark" src="/icons/logo-mark.png" alt="" aria-hidden="true">
    <h2 class="gen-read">Ta marque prend vie</h2>
    <div class="gen-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${Math.max(4, Math.round((done / total) * 100))}%"></i></div>
    <p class="gen-now" role="status">${esc(now)}…</p>
    <p class="gen-count">${done} sur ${total} parties prêtes</p>
  </div></main></div>`;
}
