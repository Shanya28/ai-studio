import { GEN_MODULES, EVENT_TYPES, BRAND_TYPES, BEAUTY_TYPES } from "../lib/palettes";
import { state, esc } from "../state";
import { Side } from "./side";

/** L'état de chaque carte suit les événements NDJSON réels de /projects/stream :
    pas d'animation chronométrée, elle reflète ce que le serveur vient d'envoyer. */
export function Generating(): string {
  const d = state.draft;
  const label = d.studio === "brand" ? (BRAND_TYPES.find(t => t.id === d.type) || ({} as any)).label
    : d.studio === "beauty" ? (BEAUTY_TYPES.find(t => t.id === d.type) || ({} as any)).label
      : (EVENT_TYPES.find(t => t.id === d.type) || ({} as any)).label;
  const modules = GEN_MODULES[d.studio || "event"];
  const done = modules.filter(([key]) => state.genStatus[key]).length;
  return `<div class="shell">${Side("create")}<main class="main"><div class="gen-wrap">
    <h2 class="gen-read">Le modèle construit ${label ? `« ${esc(label)} »` : "ton projet"}, module par module.</h2>
    <div class="gen-grid">${modules.map(([key, l, ic]) => {
      const st = state.genStatus[key];
      return `<div class="gen-card ${st || "pending"}"><i>${ic}</i><b>${esc(l)}</b>${st === "done" ? "<em>✓ reçu</em>" : st === "failed" ? "<em>indisponible</em>" : "<em>…</em>"}</div>`;
    }).join("")}</div>
    <p class="sub" style="margin-top:22px">${done} sur ${modules.length} modules reçus. Ton projet s'ouvre dès que le dernier arrive…</p>
  </div></main></div>`;
}
