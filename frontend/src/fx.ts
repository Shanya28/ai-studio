import type { Project } from "./types";
import { api, ApiError } from "./lib/api";
import { state, esc, toast, renderFn, replaceProject } from "./state";

/* ---------- ACTIONS IA, DANS LES MODULES ---------- */
/* Chaque action interroge le serveur : soit une opération déterministe (/ops), soit une nouvelle
   génération du module concerné (/regenerate). Jamais de donnée fabriquée localement. */
export const cycle = <T,>(arr: T[], cur: T): T => arr[(arr.indexOf(cur) + 1) % arr.length]!;

interface FxResult { project: Project; text?: string; }
interface FxDef { l: string; run(p: Project): Promise<FxResult>; }

function regenFx(label: string, moduleName: string, text: string): FxDef {
  return {
    l: label, async run(p) {
      const project = await api<Project>(`/projects/${p.id}/regenerate`, { method: "POST", body: { module: moduleName } });
      return { project, text };
    },
  };
}
function opsFx(label: string, ops: unknown[] | ((p: Project) => unknown[]), text: string): FxDef {
  return {
    l: label, async run(p) {
      const project = await api<Project>(`/projects/${p.id}/ops`, { method: "POST", body: { ops: typeof ops === "function" ? ops(p) : ops } });
      return { project, text };
    },
  };
}

export const FX: Record<string, FxDef> = {
  "brand-premium": opsFx("Monter en gamme", [{ op: "scalePrices", factor: 1.3 }], "Prix remontés de 30 %."),
  "brand-access": opsFx("Rendre accessible", [{ op: "scalePrices", factor: .75 }], "Prix baissés de 25 %."),
  "brand-names": regenFx("Autres noms", "names", "Nouvelles propositions de noms."),
  "brand-logo": opsFx("Autre concept", p => [{ op: "setLogo", value: cycle(["wordmark", "monogramme", "embleme"], (p.modules.visual || {}).logo || "wordmark") }], "Logo changé."),
  "brand-captions": regenFx("Autres légendes", "social", "Contenu Instagram renouvelé."),
  "brand-launch": regenFx("Autre plan", "launch", "Plan de lancement renouvelé."),
};

export async function runFx(p: Project | undefined, id: string): Promise<void> {
  const fx = FX[id]; if (!fx || state.fxBusy || !p) return;
  state.fxBusy = id; renderFn();
  try {
    const { project, text } = await fx.run(p);
    replaceProject(project);
    state.flash = { id, text: text || "Mis à jour." };
  } catch (err: any) {
    toast(err instanceof ApiError && err.status === 402 ? "Débloque ce projet pour continuer" : err.message || "Une erreur est survenue");
  } finally {
    state.fxBusy = null; renderFn();
  }
}

/** En-tête de module : le titre, la note, et les actions IA du module. */
export function cardHead(title: string, note?: string, ids?: string[]): string {
  ids = ids || [];
  const acts = ids.filter(i => FX[i]).map(i => `<button class="fx" data-fx="${i}" ${state.fxBusy ? "disabled" : ""}>${state.fxBusy === i ? "…" : FX[i]!.l}</button>`).join("");
  const flash = state.flash && ids.includes(state.flash.id) ? `<div class="fx-note">${esc(state.flash.text)}</div>` : "";
  return `<div class="card-head"><div><h3>${title}</h3>${note ? `<p class="note">${note}</p>` : ""}</div>
    ${acts ? `<div class="fx-row">${acts}</div>` : ""}</div>${flash}`;
}
