import type { FeedbackKind } from "../types";
import { api, authToken } from "../lib/api";
import { missionOf, type Mission } from "../lib/missions";
import { state, cur, esc, renderFn, toast } from "../state";

/* ---------- « MON AVIS » (période de test) ----------
   Un bouton discret sur les écrans connectés ouvre un formulaire par-dessus l'écran en cours :
   l'appli joint d'elle-même où la testeuse était (vue, projet), son téléphone et, si elle le
   veut, une capture. Avec son code de testeuse (lib/missions.ts), elle y retrouve aussi sa
   mission et coche ses étapes. Pas un chat : rien ne lui répond ici, l'opératrice lit tout
   dans #/admin-retours (views/admin-feedback.ts) et revient vers elle par ses propres moyens. */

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

/** Sa mission et ses étapes cochées, gardées dans ses préférences de compte : elle les
    retrouve sur un autre téléphone. */
export const myMission = (): Mission | null => missionOf(state.user?.prefs?.mission);
const myDone = (): number[] => {
  const d = state.user?.prefs?.missionDone;
  return Array.isArray(d) ? d.filter((n): n is number => Number.isInteger(n)) : [];
};

/* Les enregistrements partent un par un, chacun avec les préférences du moment : deux cases
   cochées vite l'une après l'autre envoyaient deux requêtes simultanées, et la plus ancienne
   arrivée en dernier effaçait la seconde case. */
let saving: Promise<void> = Promise.resolve();

function savePrefs(patch: Record<string, unknown>): Promise<void> {
  if (!state.user) return Promise.resolve();
  state.user.prefs = { ...(state.user.prefs ?? {}), ...patch };
  renderFn();
  saving = saving.then(async () => {
    try { await api("/auth/me/prefs", { method: "PUT", body: state.user?.prefs ?? {} }); }
    catch (err: any) { toast(err.message); }
  });
  return saving;
}

export function setMissionCode(): Promise<void> | void {
  const m = missionOf(state.feedback.code);
  if (!m) { state.feedback.codeError = "Ce code ne correspond à aucune mission. Vérifie le message que tu as reçu."; return renderFn(); }
  state.feedback.code = ""; state.feedback.codeError = null;
  return savePrefs({ mission: m.code, missionDone: [] });
}

export function clearMissionCode(): Promise<void> {
  state.feedback.step = null;
  return savePrefs({ mission: undefined, missionDone: undefined });
}

export function toggleMissionStep(step: number, done: boolean): Promise<void> {
  const set = new Set(myDone());
  if (done) set.add(step); else set.delete(step);
  return savePrefs({ missionDone: [...set].sort((a, b) => a - b) });
}

export function FeedbackFab(): string {
  if (!state.user?.feedbackOpen || state.user.isAdmin || !authToken() || HIDDEN_ON.has(state.view) || state.feedback.open) return "";
  return `<button class="fb-fab" data-act="feedback-open" aria-label="Ma mission et mon avis sur Wura">Mon avis</button>`;
}

function MissionBlock(m: Mission | null): string {
  const f = state.feedback;
  if (!m) return `<div class="fb-mission">
    <label for="fb-code" class="fb-mission-label">Tu as reçu un code de testeuse ?</label>
    <div class="fb-code-row"><input id="fb-code" class="inp" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Ex : B1" value="${esc(f.code)}">
      <button class="btn sm" data-act="mission-code">Voir ma mission</button></div>
    ${f.codeError ? `<p class="fb-error">${esc(f.codeError)}</p>` : ""}
  </div>`;
  const done = new Set(myDone());
  return `<div class="fb-mission">
    <div class="fb-mission-head"><span class="fb-mission-label">Ta mission · ${esc(m.code)}</span><span class="note">${done.size} sur ${m.steps.length}</span></div>
    <p style="margin:4px 0 8px">${esc(m.mission)}</p>
    <div class="fb-steps">${m.steps.map((s, i) => `<label class="fb-step ${done.has(i + 1) ? "is-done" : ""}">
      <input type="checkbox" data-mission-step="${i + 1}" ${done.has(i + 1) ? "checked" : ""}><span><b>${i + 1}.</b> ${esc(s)}</span></label>`).join("")}</div>
    <button class="fb-link" data-act="mission-clear">Changer de code</button>
  </div>`;
}

export function FeedbackModal(): string {
  const f = state.feedback;
  if (!f.open) return "";
  if (f.sent) return `<div class="modal-overlay" id="feedback-overlay"><div class="modal-card fb-card">
    <h2 class="fb-title">Merci, c'est reçu</h2>
    <p class="note">Ton retour m'aide vraiment. Tu peux en envoyer autant que tu veux.</p>
    <div class="fb-actions"><button class="btn ghost sm" data-act="feedback-again">Envoyer un autre</button><button class="btn sm" data-act="feedback-close">Fermer</button></div>
  </div></div>`;
  const m = myMission();
  return `<div class="modal-overlay" id="feedback-overlay"><div class="modal-card fb-card" role="dialog" aria-labelledby="fb-title">
    <div class="fb-head"><h2 class="fb-title" id="fb-title">Mon avis</h2>
      <button class="btn-close" data-act="feedback-close" aria-label="Fermer">×</button></div>
    ${MissionBlock(m)}
    <p class="note" style="margin:16px 0 10px">Quelque chose à me dire ? L'écran où tu es et ton téléphone sont joints tout seuls.</p>
    <div class="fb-kinds">${FEEDBACK_KINDS.map((k) => `<button class="chip ${f.kind === k.id ? "on" : ""}" data-fb-kind="${k.id}">${k.label}</button>`).join("")}</div>
    <div class="field" style="margin-top:16px"><label for="fb-message">Raconte-moi</label>
      <textarea id="fb-message" rows="4" maxlength="2000" placeholder="Ce que tu voulais faire, et ce qui s'est passé">${esc(f.message)}</textarea></div>
    ${m ? `<div class="field" style="margin-top:14px"><label for="fb-step">C'était à quelle étape ? <small style="color:var(--gris);font-weight:400">(facultatif)</small></label>
      <select id="fb-step" class="inp"><option value="">Aucune en particulier</option>${m.steps.map((s, i) => `<option value="${i + 1}" ${f.step === i + 1 ? "selected" : ""}>${i + 1}. ${esc(s.length > 60 ? s.slice(0, 57) + "..." : s)}</option>`).join("")}</select></div>` : ""}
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
  state.feedback = { open, kind: null, message: "", step: null, screenshot: null, busy: false, error: null, sent: false, code: "", codeError: null };
}

export async function submitFeedback(): Promise<void> {
  const f = state.feedback;
  if (!f.kind) { f.error = "Choisis d'abord ce qui se passe : bloquée, bizarre, une idée, ou j'aime."; return renderFn(); }
  if (f.message.trim().length < 3) { f.error = "Écris quelques mots pour que je comprenne."; return renderFn(); }
  f.busy = true; f.error = null; renderFn();
  try {
    await api("/feedback", { method: "POST", body: {
      kind: f.kind, message: f.message.trim(), mission: myMission()?.code ?? null, step: f.step, view: state.view,
      projectId: state.view === "project" || state.view === "generating" ? cur()?.id ?? null : null,
      device: `${navigator.userAgent.slice(0, 240)} · ${window.innerWidth}×${window.innerHeight}`,
      screenshot: f.screenshot,
    } });
    f.sent = true;
  } catch (err: any) { f.error = err.message; }
  f.busy = false; renderFn();
}
