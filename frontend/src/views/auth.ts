import { api, setAuthToken } from "../lib/api";
import type { User } from "../types";
import { state, esc, $, go, renderFn } from "../state";
import { PALETTES } from "../lib/palettes";
import { UI_PHOTO, uiPhoto, invitationCard, logoCard } from "../lib/cards";
import type { InvitationView } from "../types";

function authVisual(): string {
  const c = PALETTES["rose-or"].c;
  const demo: { invitation: InvitationView } = {
    invitation: {
      template: "arche", line1: "Tu es invitée", line2: "Mes 20 ans", line3: "samedi 18 octobre",
      line4: "Rooftop, Cotonou", line5: "", rsvp: "", bg: c[0]!, ink: c[4]!, accent: c[2]!, palette: c,
    },
  };
  return `<div class="auth-visual" aria-hidden="true">
    <p class="auth-tagline">Une idée en tête ?<br><em>Rends-la réelle.</em></p>
    <div class="auth-cards">
      <div class="auth-card ac-1">${invitationCard(demo, 92, undefined, UI_PHOTO.invitation)}<b>Event</b></div>
      <div class="auth-card ac-2">${logoCard("Lunora", c, "wordmark", 150, UI_PHOTO.brand)}<b>Brand</b></div>
      <div class="auth-card ac-3">${uiPhoto(UI_PHOTO.beauty, "Nail art, exemple de look")}<b>Beauty</b></div>
      <div class="auth-card ac-4">${uiPhoto(UI_PHOTO.tech, "Bureau prêt pour un entretien")}<b>Carrière</b></div>
    </div>
  </div>`;
}

function forgotPanel(): string {
  const a = state.auth;
  if (a.forgotSent) return `<div class="field"><p class="sub" style="margin:0">Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé. Vérifie aussi tes spams.</p>
    <button class="chip" id="au-switch" data-mode="login" style="margin-top:16px">← Retour à la connexion</button></div>`;
  return `<div class="field">
    <label for="au-email">Email</label><input class="inp" id="au-email" type="email" value="${esc(a.email)}" style="margin-bottom:12px">
    ${a.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:0">${esc(a.error)}</p>` : ""}
    <button class="btn" id="au-forgot-submit" ${a.busy ? "disabled" : ""}>${a.busy ? "…" : "Envoyer le lien"}</button>
    <br><button class="chip" id="au-switch" data-mode="login" style="margin-top:14px">← Retour à la connexion</button>
  </div>`;
}

/* ---------- AUTHENTIFICATION ---------- */
export function Auth(): string {
  const a = state.auth;
  if (a.mode === "forgot") return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:26px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="AI Studio" width="44" height="44"><div class="logo-text"><b>AI Studio</b><span>for Girls</span></div></div>
    <h1 class="hi">Mot de passe oublié</h1>
    <p class="sub">On t'envoie un lien pour en choisir un nouveau.</p>
    ${forgotPanel()}
  </main>${authVisual()}</div>`;

  return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:26px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="AI Studio" width="44" height="44"><div class="logo-text"><b>AI Studio</b><span>for Girls</span></div></div>
    <h1 class="hi">${a.mode === "login" ? "Content de te revoir" : "Créer ton compte"}</h1>
    <p class="sub">${a.mode === "login" ? "Connecte-toi pour retrouver tes projets." : "Un espace pour transformer tes idées en créations concrètes."}</p>

    <button class="btn ghost auth-google" disabled title="Bientôt disponible">
      <span>Continuer avec Google</span><small class="pill soon">Bientôt</small></button>
    <div class="auth-divider"><span>ou avec ton email</span></div>

    <div class="field">
      ${a.mode === "register" ? `<label for="au-name">Prénom</label><input class="inp" id="au-name" value="${esc(a.name)}" style="margin-bottom:12px">` : ""}
      <label for="au-email">Email</label><input class="inp" id="au-email" type="email" value="${esc(a.email)}" style="margin-bottom:12px">
      <label for="au-pass">Mot de passe</label>
      <div class="auth-pass-wrap">
        <input class="inp" id="au-pass" type="password" value="${esc(a.password)}" placeholder="Huit caractères minimum">
        <button type="button" class="auth-pass-toggle" id="au-pass-toggle" aria-label="Afficher le mot de passe">Afficher</button>
      </div>
      ${a.mode === "login" ? `<button type="button" class="auth-forgot" id="au-switch" data-mode="forgot">Mot de passe oublié ?</button>` : ""}
      ${
        // target="_blank" et un vrai href, jamais data-go : un clic pendant l'inscription
        // ne doit pas faire quitter la page et perdre l'email/mot de passe déjà tapés.
        a.mode === "register" ? `<label class="auth-consent"><input type="checkbox" id="au-legal" ${a.legalAccepted ? "checked" : ""}>
        <span>J'accepte les <a href="#/cgu" target="_blank" rel="noopener">conditions d'utilisation</a> et la <a href="#/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label>` : ""}
      ${a.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:12px">${esc(a.error)}</p>` : ""}
      <button class="btn" id="au-submit" style="margin-top:18px" ${a.busy ? "disabled" : ""}>${a.busy ? "…" : a.mode === "login" ? "Se connecter" : "Créer mon compte →"}</button>
      <br><button class="chip" id="au-mode-switch" style="margin-top:14px">${a.mode === "login" ? "Pas encore de compte ? En créer un" : "Déjà un compte ? Se connecter"}</button>
    </div>
  </main>
  ${authVisual()}</div>`;
}

export async function submitAuth(): Promise<void> {
  const a = state.auth;
  a.email = ($("#au-email") as HTMLInputElement).value.trim();
  a.password = ($("#au-pass") as HTMLInputElement).value;
  if (a.mode === "register") {
    a.name = ($("#au-name") as HTMLInputElement).value.trim();
    a.legalAccepted = ($("#au-legal") as HTMLInputElement).checked;
  }
  if (!a.email || a.password.length < 8) { a.error = "Email valide et mot de passe de huit caractères minimum."; return renderFn(); }
  if (a.mode === "register" && !a.legalAccepted) { a.error = "Tu dois accepter les conditions d'utilisation et la politique de confidentialité pour créer un compte."; return renderFn(); }
  a.error = null; a.busy = true; renderFn();
  try {
    const path = a.mode === "login" ? "/auth/login" : "/auth/register";
    const body = a.mode === "login" ? { email: a.email, password: a.password } : { email: a.email, password: a.password, name: a.name || undefined };
    const res = await api<{ token: string; user: User }>(path, { method: "POST", body });
    setAuthToken(res.token); state.user = res.user; state.draft.host = res.user.name;
    try { const me = await api<User>("/auth/me"); if (me.prefs) state.draft = { ...state.draft, ...(me.prefs as any) }; } catch {}
    a.busy = false; a.error = null;
    const next = state.authNext || "dashboard", tab = state.authTab ?? undefined;
    state.authNext = null; state.authTab = null;
    go(next, tab);
  } catch (err: any) { a.busy = false; a.error = err.message || "Une erreur est survenue"; renderFn(); }
}

export async function submitForgotPassword(): Promise<void> {
  const a = state.auth;
  a.email = ($("#au-email") as HTMLInputElement).value.trim();
  if (!a.email) { a.error = "Écris ton email d'abord."; return renderFn(); }
  a.error = null; a.busy = true; renderFn();
  try {
    await api("/auth/forgot-password", { method: "POST", body: { email: a.email } });
    a.busy = false; a.forgotSent = true; renderFn();
  } catch (err: any) { a.busy = false; a.error = err.message || "Une erreur est survenue"; renderFn(); }
}
