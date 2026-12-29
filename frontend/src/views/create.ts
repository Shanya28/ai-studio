import { apiStream, authToken, userFriendlyMessage, ApiError } from "../lib/api";
import type { Project, StreamEvent } from "../types";
import { ZONES } from "../lib/zones";
import { state, $, go, replaceProject, toast, renderFn, resetDraft } from "../state";
import { playSparkle } from "../lib/sound";

/* ---------- SÉQUENCE DE GÉNÉRATION ---------- */
/** Si la création échoue, retour à l'Accueil avec ce qu'elle a tapé (state.draft). */
async function runGeneration(text: string, overrides: Record<string, unknown>): Promise<void> {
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
    go("dashboard");
    // Une ApiError porte déjà le bon texte (messageOf, lib/api.ts) : ne pas la retraduire.
    toast(err instanceof ApiError ? err.message : userFriendlyMessage(err));
  }
}

/** Le champ de l'Accueil : une phrase suffit, le nom est facultatif. Le type (bijoux, mode...)
    est lu dans le texte par le modèle, on ne le demande pas. */
export async function submitIdea(): Promise<void> {
  const d = state.draft;
  d.text = (($("#mir-input") as HTMLTextAreaElement | null)?.value || "").trim();
  d.title = (($("#f-title") as HTMLInputElement | null)?.value || "").trim();
  if (d.text.length < 10) return toast("Écris une phrase un peu plus longue, par exemple « je lance ma marque de bijoux »");
  if (!authToken()) return go("dashboard");
  const overrides: Record<string, unknown> = {};
  if (d.title) overrides.title = d.title;
  if (d.pickPalette) overrides.palette = d.pickPalette;
  if (d.pickVibe) overrides.vibe = d.pickVibe;
  if (d.styleDNA) overrides.styleDNA = d.styleDNA;
  return runGeneration(d.text, overrides);
}
