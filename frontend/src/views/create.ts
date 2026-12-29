import { apiStream, authToken, userFriendlyMessage, ApiError } from "../lib/api";
import type { Project, StreamEvent } from "../types";
import { BRAND_PHOTO } from "../lib/cards";
import { ZONES } from "../lib/zones";
import { state, esc, $, go, replaceProject, toast, renderFn, resetDraft } from "../state";
import { Side } from "./side";
import { playSparkle } from "../lib/sound";

/** Créer une marque : raconter son idée, donner un nom si elle en a déjà un, c'est tout. Le type
    (bijoux, mode...) est lu dans le texte par le modèle, on ne le demande pas. */
export function Create(): string {
  const d = state.draft;
  return `<div class="shell">${Side("create")}<main class="main st-page st-one">
    <div class="st-banner">
      <img src="${BRAND_PHOTO}" alt="">
      <h1>Crée ta marque</h1>
    </div>

    <div class="card st-form">
      <label for="brief" class="st-label">Raconte ton idée</label>
      <p class="st-hint">Ce que tu vends, à qui, ton style.</p>
      <textarea id="brief" rows="6" class="inp" style="width:100%;padding:14px 16px;font-size:14.5px;line-height:1.6;border-radius:14px;resize:vertical;min-height:140px;box-sizing:border-box;border:1.5px solid var(--trait);background:var(--fond-carte)" placeholder="Ex : une marque de bijoux inspirée des fleurs, accessible mais élégante, vendue sur Instagram à Cotonou.">${esc(d.text)}</textarea>

      <div style="margin-top:20px">
        <label for="f-title" style="font-size:12.5px;color:var(--gris);display:block;margin-bottom:4px">
          Nom de la marque <small style="font-weight:400">(facultatif)</small>
        </label>
        <input class="inp" id="f-title" value="${esc(d.title)}" placeholder="Si tu en as un, sinon Wura t'en propose trois">
      </div>

      <button class="btn st-go" id="go-generate">Créer ma marque</button>
    </div>
    <p class="st-ideas"><a href="#/inspirations" data-go="inspirations">Des idées pour commencer</a></p>
  </main></div>`;
}

/* ---------- SÉQUENCE DE GÉNÉRATION ---------- */
/** Commune à submitCreate() (écran Créer) et submitIdea() (champ de l'accueil). `from` : l'écran
    où revenir si la création échoue, pour que le texte tapé ne soit pas perdu. */
async function runGeneration(text: string, overrides: Record<string, unknown>, from: "create" | "dashboard"): Promise<void> {
  state.genStatus = {}; state.briefReceived = false;
  go("generating");
  const result: { project: Project | null } = { project: null };
  try {
    await apiStream<StreamEvent>("/projects/stream", { body: { text, overrides } }, (evt) => {
      // Message écrit pour elle (ex. génération en pause pour aujourd'hui) : tel quel.
      if (evt.type === "error") throw new Error(evt.pourUtilisatrice ? evt.message : userFriendlyMessage(evt.message));
      if (evt.type === "project") state.briefReceived = true;
      if (evt.type === "module") state.genStatus[evt.name] = evt.project.failed.includes(evt.name) ? "failed" : "done";
      if (evt.type === "done") result.project = evt.project;
      renderFn();
    });
    const project = result.project;
    if (!project) throw new Error("La génération a échoué, réessaie");
    replaceProject(project); state.current = project.id;
    playSparkle();
    resetDraft();
    go("project", ZONES[0]![0]);
    toast("Ta marque est prête");
  } catch (err: any) {
    go(from);
    // Une ApiError porte déjà le bon texte (messageOf, lib/api.ts) : ne pas la retraduire.
    toast(err instanceof ApiError ? err.message : userFriendlyMessage(err));
  }
}

const TOO_SHORT = "Écris une phrase un peu plus longue, par exemple « je lance ma marque de bijoux »";

export async function submitCreate(): Promise<void> {
  const d = state.draft;
  d.text = ($("#brief") as HTMLTextAreaElement).value;
  d.title = ($("#f-title") as HTMLInputElement).value;
  if (d.text.trim().length < 10) return toast(TOO_SHORT);
  const overrides: Record<string, unknown> = {};
  if (d.title.trim()) overrides.title = d.title.trim();
  if (d.styleDNA) overrides.styleDNA = d.styleDNA;
  return runGeneration(d.text, overrides, "create");
}

/** Le champ de l'accueil connecté : une phrase suffit. */
export async function submitIdea(): Promise<void> {
  const text = (($("#mir-input") as HTMLTextAreaElement | null)?.value || "").trim();
  if (text.length < 10) return toast(TOO_SHORT);
  state.draft.text = text;
  if (!authToken()) {
    state.authNext = "create";
    toast("Crée ton compte en 30 secondes pour voir ta marque prendre vie");
    return go("auth");
  }
  return runGeneration(text, {}, "dashboard");
}
