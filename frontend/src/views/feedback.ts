import type { FeedbackKind } from "../types";
import { api, authToken } from "../lib/api";
import { state, cur, esc, renderFn } from "../state";

/* ---------- « MON AVIS » (période de test) ----------
   Un bouton discret sur les écrans connectés ouvre un formulaire par-dessus l'écran en cours :
   l'appli joint d'elle-même où la testeuse était (vue, projet), son téléphone et, si elle le
   veut, une capture. Pas un chat : rien ne lui répond ici, l'opératrice lit tout dans
   #/admin-retours (views/admin-feedback.ts) et revient vers elle par ses propres moyens. */

export const FEEDBACK_KINDS: { id: FeedbackKind; label: string }[] = [
  { id: "bloque", label: "Je suis bloquée" },
  { id: "bizarre", label: "C'est bizarre" },
  { id: "idee", label: "J'ai une idée" },
  { id: "aime", label: "J'aime" },
];

/** Miroir de SCREENSHOT_LIMITS (backend/src/domain/imageInput.ts) : un écran de téléphone
    reste lisible en 1 200 px. */
export const SCREENSHOT_MAX = { side: 1200, bytes: 170_000 };

/** Écrans où le bouton n'a rien à faire : avant connexion, et les pages vues par les invitées. */
const HIDDEN_ON = new Set(["landing", "auth", "public", "invite", "reset-password", "admin-retours"]);

export function FeedbackFab(): string {
  if (!state.user?.feedbackOpen || !authToken() || HIDDEN_ON.has(state.view) || state.feedback.open) return "";
  return `<button class="fb-fab" data-act="feedback-open" aria-label="Donner mon avis sur Wura">Mon avis</button>`;
}

export function FeedbackModal(): string {
  const f = state.feedback;
  if (!f.open) return "";
  if (f.sent) return `<div class="modal-overlay" id="feedback-overlay"><div class="modal-card fb-card">
    <h2 class="fb-title">Merci, c'est reçu</h2>
    <p class="note">Ton retour m'aide vraiment. Tu peux en envoyer autant que tu veux.</p>
    <div class="fb-actions"><button class="btn ghost sm" data-act="feedback-again">Envoyer un autre</button><button class="btn sm" data-act="feedback-close">Fermer</button></div>
  </div></div>`;
  return `<div class="modal-overlay" id="feedback-overlay"><div class="modal-card fb-card" role="dialog" aria-labelledby="fb-title">
    <div class="fb-head"><h2 class="fb-title" id="fb-title">Mon avis</h2>
      <button class="btn-close" data-act="feedback-close" aria-label="Fermer">×</button></div>
    <p class="note" style="margin:0 0 14px">L'écran où tu es et ton téléphone sont joints tout seuls.</p>
    <div class="fb-kinds">${FEEDBACK_KINDS.map((k) => `<button class="chip ${f.kind === k.id ? "on" : ""}" data-fb-kind="${k.id}">${k.label}</button>`).join("")}</div>
    <div class="field" style="margin-top:16px"><label for="fb-message">Raconte-moi</label>
      <textarea id="fb-message" rows="4" maxlength="2000" placeholder="Ce que tu voulais faire, et ce qui s'est passé">${esc(f.message)}</textarea></div>
    <div class="field" style="margin-top:14px"><label for="fb-step">Étape de ta mission <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <select id="fb-step" class="inp"><option value="">Aucune</option>${Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<option value="${n}" ${f.step === n ? "selected" : ""}>Étape ${n}</option>`).join("")}</select></div>
    <div class="field" style="margin-top:14px"><label>Une capture d'écran <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <div class="photo-pick">${f.screenshot ? `<img src="${esc(f.screenshot)}" alt="Ta capture d'écran">` : ""}
        <div class="photo-pick-actions"><label class="btn sm ghost" for="fb-shot">${f.screenshot ? "Changer" : "Choisir une capture"}</label>
          ${f.screenshot ? `<button class="btn sm ghost" data-act="feedback-shot-clear">Retirer</button>` : ""}</div>
        <input type="file" id="fb-shot" accept="image/jpeg,image/png"></div></div>
    ${f.error ? `<p class="fb-error">${esc(f.error)}</p>` : ""}
    <div class="fb-actions"><button class="btn sm" data-act="feedback-send" ${f.busy ? "disabled" : ""}>${f.busy ? "Envoi…" : "Envoyer"}</button></div>
  </div></div>`;
}

export function resetFeedback(open: boolean): void {
  state.feedback = { open, kind: null, message: "", step: null, screenshot: null, busy: false, error: null, sent: false };
}

export async function submitFeedback(): Promise<void> {
  const f = state.feedback;
  if (!f.kind) { f.error = "Choisis d'abord ce qui se passe : bloquée, bizarre, une idée, ou j'aime."; return renderFn(); }
  if (f.message.trim().length < 3) { f.error = "Écris quelques mots pour que je comprenne."; return renderFn(); }
  f.busy = true; f.error = null; renderFn();
  try {
    await api("/feedback", { method: "POST", body: {
      kind: f.kind, message: f.message.trim(), step: f.step, view: state.view,
      projectId: state.view === "project" || state.view === "generating" ? cur()?.id ?? null : null,
      device: `${navigator.userAgent.slice(0, 240)} · ${window.innerWidth}×${window.innerHeight}`,
      screenshot: f.screenshot,
    } });
    f.sent = true;
  } catch (err: any) { f.error = err.message; }
  f.busy = false; renderFn();
}
