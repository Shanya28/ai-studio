import type { StudioId } from "../types";
import { GEN_MODULES, EVENT_TYPES, CEREMONY_TYPES, BRAND_TYPES, BEAUTY_TYPES, TECH_TYPES, MONEY_TYPES, beautyModulesFor, techModulesFor, eventModulesFor, moneyModulesFor } from "../lib/palettes";
import { state, esc } from "../state";
import { Side } from "./side";

/** Liste des modules réellement attendus : pour Beauty, dépend du focus choisi dans le
    wizard (voir Project.beautyFocus côté serveur), jamais les dix systématiquement. */
function modulesFor(studio: StudioId): [string, string][] {
  if (studio === "money") return moneyModulesFor(state.draft.type);
  if (studio === "tech") return techModulesFor(state.draft.type);
  if (studio === "event") return eventModulesFor(state.draft.type);
  return studio === "beauty" ? beautyModulesFor(state.draft.beautyFocus) : GEN_MODULES[studio];
}

/** Regroupe les modules réels d'un studio en trois grandes étapes narratives (direction,
    construction, finitions), à parts à peu près égales. Aucune étape n'est fabriquée :
    chacune ne passe à "faite" que lorsque tous les modules réels qui la composent sont
    arrivés (événements NDJSON de /projects/stream), voir submitCreate() dans create.ts. */
function phasesFor(studio: StudioId): { label: string; keys: string[] }[] {
  const modules = modulesFor(studio).map(([key]) => key);
  const n = modules.length, c1 = Math.ceil(n / 3), c2 = Math.ceil((2 * n) / 3);
  return [
    { label: "Choisir une direction créative", keys: modules.slice(0, c1) },
    { label: "Construire ton univers", keys: modules.slice(c1, c2) },
    { label: "Peaufiner les détails", keys: modules.slice(c2) },
  ];
}

/** L'état de chaque carte suit les événements NDJSON réels de /projects/stream :
    pas d'animation chronométrée, elle reflète ce que le serveur vient d'envoyer. */
export function Generating(): string {
  const d = state.draft;
  if (!d.studio) {
    // "Make it real" : le studio n'est connu qu'une fois le brief lu (évènement {type:"project"}),
    // pas avant. Pas de grille de modules tant qu'on ne sait pas laquelle est la bonne.
    return `<div class="shell">${Side("dashboard")}<main class="main"><div class="gen-wrap">
      <h2 class="gen-read">L'Atelier étudie ton projet…</h2>
      <div class="gen-steps"><div class="gen-step active"><i>●</i><span>Mise en forme des idées…</span></div></div>
    </div></main></div>`;
  }
  const studio = d.studio;
  const label = d.studio === "money" ? (MONEY_TYPES.find(t => t.id === d.type) || ({} as any)).label
    : d.studio === "brand" ? (BRAND_TYPES.find(t => t.id === d.type) || ({} as any)).label
    : d.studio === "beauty" ? (BEAUTY_TYPES.find(t => t.id === d.type) || ({} as any)).label
    : d.studio === "tech" ? (TECH_TYPES.find(t => t.id === d.type) || ({} as any)).label
      : ([...EVENT_TYPES, ...CEREMONY_TYPES].find(t => t.id === d.type) || ({} as any)).label;
  const modules = modulesFor(studio);
  const done = modules.filter(([key]) => state.genStatus[key]).length;

  const steps = [{ label: "Comprendre ton idée", done: state.briefReceived }, ...phasesFor(studio).map(ph => ({
    label: ph.label, done: state.briefReceived && ph.keys.every(k => state.genStatus[k]),
  }))];
  let current = false;
  const stepsHtml = steps.map(s => {
    const active = !s.done && !current && (current = true);
    return `<div class="gen-step ${s.done ? "done" : active ? "active" : ""}">
      <i>${s.done ? "✓" : active ? "●" : "○"}</i><span>${s.label}${active ? "…" : ""}</span></div>`;
  }).join("");

  return `<div class="shell">${Side("create")}<main class="main"><div class="gen-wrap">
    <h2 class="gen-read">${label ? `« ${esc(label)} »` : "Ton projet"} prend vie.</h2>
    <div class="gen-steps">${stepsHtml}</div>
    <div class="gen-grid">${modules.map(([key, l]) => {
      const st = state.genStatus[key];
      return `<div class="gen-card ${st || "pending"}"><b>${esc(l)}</b>${st === "done" ? "<em>✓ prêt</em>" : st === "failed" ? "<em>indisponible</em>" : "<em>…</em>"}</div>`;
    }).join("")}</div>
    <p class="sub" style="margin-top:22px">${done} sur ${modules.length} éléments assemblés. L'Atelier finalise ton dossier…</p>
  </div></main></div>`;
}
