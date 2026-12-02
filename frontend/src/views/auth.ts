import { api, setAuthToken, userFriendlyMessage } from "../lib/api";
import { googleClientId } from "../lib/googleSignIn";
import type { User } from "../types";
import { state, esc, $, go, renderFn } from "../state";
import { UI_PHOTO } from "../lib/cards";

/** Panneau visuel de la connexion (ordinateur seulement) : une mosaïque des photos fixes de
    l'interface, une par studio, qui remplit toute la moitié droite de l'écran. */
/** Bouton occupé : une roue qui tourne et ce qui se passe, au lieu de « … » qui donnait l'air
    figé. Si l'attente dure (serveur qui se réveille, réseau lent), une phrase apparaît dessous
    au bout de 6 secondes, par une animation CSS (.au-slow), sans minuteur. */
export function busyLabel(text: string): string {
  return `<span class="au-spin" aria-hidden="true"></span>${text}`;
}
const SLOW_NOTE = `<p class="au-slow" role="status">Ça prend un peu plus de temps que d'habitude, ne ferme pas la page.</p>`;

function authVisual(): string {
  const tile = (cls: string, src: string, label: string) =>
    `<figure class="av-tile ${cls}"><img src="${src}" alt="" loading="lazy"><figcaption>${label}</figcaption></figure>`;
  return `<div class="auth-visual" aria-hidden="true">
    <p class="auth-tagline">Une idée en tête ?<br><em>Rends-la réelle.</em></p>
    <div class="av-grid">
      ${tile("av-brand", UI_PHOTO.brand, "Brand")}
      ${tile("av-event", UI_PHOTO.event, "Fêtes et cérémonies")}
      ${tile("av-beauty", UI_PHOTO.beauty, "Beauté")}
      ${tile("av-tech", UI_PHOTO.tech, "Carrière")}
      ${tile("av-money", UI_PHOTO.money, "Budget")}
    </div>
  </div>`;
}

function verifyPanel(): string {
  const a = state.auth;
  return `
  <div class="field" style="text-align:center">
    <div style="width:56px;height:56px;background:rgba(185,131,122,0.12);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;color:var(--rose)">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
    </div>
    <h2 style="font-size:20px;margin:0 0 6px;color:var(--encre);font-family:Fraunces,serif">Vérifie ta boîte mail</h2>
    <p class="sub" style="margin:0 0 18px;font-size:14px;color:var(--gris);line-height:1.5">
      Un email est parti à <strong style="color:var(--encre)">${esc(a.email)}</strong>.<br>Touche son bouton, ou tape ici le code reçu.
    </p>

    ${a.verificationSent ? `<div style="background:rgba(46,125,50,0.1);color:#2E7D32;border:1px solid rgba(46,125,50,0.25);border-radius:10px;padding:10px 14px;font-size:13px;margin-bottom:14px">Nouvel email envoyé. Les codes précédents marchent toujours.</div>` : ""}

    <label for="au-verify-code" style="display:block;font-size:12.5px;color:var(--gris);margin-bottom:6px">Code à 6 chiffres</label>
    <input class="inp" id="au-verify-code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="000000" value="${esc(a.verificationCode || "")}" style="text-align:center;font-size:28px;letter-spacing:8px;font-family:monospace;font-weight:700;padding:12px;margin-bottom:12px" autofocus>

    ${a.error ? `<p style="color:#A6555E;font-size:13.5px;margin:4px 0 12px">${esc(a.error)}</p>` : ""}

    <button class="btn" id="au-verify-submit" style="width:100%;padding:14px;font-size:15px;margin-bottom:12px" ${a.busy ? "disabled" : ""}>
      ${a.busy ? busyLabel("Vérification…") : "Confirmer mon compte →"}
    </button>
    ${a.busy ? SLOW_NOTE : ""}

    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px">
      <button class="chip" id="au-resend-code" type="button">Renvoyer le code</button>
      <button class="chip" id="au-switch" data-mode="register" type="button">Modifier l'email</button>
      <button class="chip" id="au-switch" data-mode="login" type="button">Connexion</button>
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
    <button class="btn" id="au-forgot-submit" ${a.busy ? "disabled" : ""}>${a.busy ? busyLabel("Envoi…") : "Envoyer le lien"}</button>
    ${a.busy ? SLOW_NOTE : ""}
    <br><button class="chip" id="au-switch" data-mode="login" style="margin-top:14px">← Retour à la connexion</button>
  </div>`;
}

/* ---------- AUTHENTIFICATION MOBILE-FIRST ---------- */
export function Auth(): string {
  const a = state.auth;
  if (a.mode === "verify") return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:20px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="Wura" width="44" height="44"><div class="logo-text"><b>Wura</b></div></div>
    ${verifyPanel()}
  </main>${authVisual()}</div>`;

  if (a.mode === "forgot") return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:26px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="Wura" width="44" height="44"><div class="logo-text"><b>Wura</b></div></div>
    <h1 class="hi">Mot de passe oublié</h1>
    <p class="sub">On t'envoie un lien pour en choisir un nouveau.</p>
    ${forgotPanel()}
  </main>${authVisual()}</div>`;

  return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:22px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="Wura" width="44" height="44"><div class="logo-text"><b>Wura</b></div></div>
    <h1 class="hi">${a.mode === "login" ? "Content de te revoir" : "Créer ton compte"}</h1>
    <p class="sub">${a.mode === "login" ? "Connecte-toi pour retrouver tes studios et projets." : "Ta marque, un événement, ta routine beauté, tes finances ou ton CV : décris ton idée, Wura prépare le projet."}</p>

    ${googleClientId() ? `<div id="au-google" class="auth-google-box"></div>
    ${a.mode === "register" ? `<p class="auth-google-legal">En continuant avec Google, tu acceptes les <a href="#/cgu" target="_blank" rel="noopener">conditions d'utilisation</a> et la <a href="#/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>.</p>` : ""}
    <div class="auth-divider"><span>ou avec ton email</span></div>` : ""}

    <div class="field">
      ${a.mode === "register" ? `<label for="au-name">Prénom</label><input class="inp" id="au-name" value="${esc(a.name)}" placeholder="Ton prénom" style="margin-bottom:12px">` : ""}
      <label for="au-email">Email</label><input class="inp" id="au-email" type="email" value="${esc(a.email)}" placeholder="ton-adresse@email.com" style="margin-bottom:12px">
      <label for="au-pass">Mot de passe</label>
      <div class="auth-pass-wrap">
        <input class="inp" id="au-pass" type="password" value="${esc(a.password)}" placeholder="Huit caractères minimum">
        <button type="button" class="auth-pass-toggle" id="au-pass-toggle" aria-label="Afficher le mot de passe">Afficher</button>
      </div>
      ${a.mode === "login" ? `<button type="button" class="auth-forgot" id="au-switch" data-mode="forgot">Mot de passe oublié ?</button>` : ""}
      ${
        a.mode === "register" ? `<label class="auth-consent"><input type="checkbox" id="au-legal" ${a.legalAccepted ? "checked" : ""}>
        <span>J'accepte les <a href="#/cgu" target="_blank" rel="noopener">conditions d'utilisation</a> et la <a href="#/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label>` : ""}
      ${a.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:12px">${esc(a.error)}</p>` : ""}
      <button class="btn" id="au-submit" style="margin-top:18px;width:100%;padding:14px;font-size:15px" ${a.busy ? "disabled" : ""}>${a.busy ? busyLabel(a.mode === "login" ? "Connexion…" : "Création du compte…") : a.mode === "login" ? "Se connecter" : "Créer mon compte →"}</button>
      ${a.busy ? SLOW_NOTE : ""}
      <br><button class="chip" id="au-mode-switch" style="margin-top:14px;width:100%">${a.mode === "login" ? "Pas encore de compte ? Créer un compte" : "Déjà inscrite ? Se connecter"}</button>
    </div>
  </main>
  ${authVisual()}</div>`;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function submitAuth(): Promise<void> {
  const a = state.auth;
  a.email = ($("#au-email") as HTMLInputElement).value.trim();
  a.password = ($("#au-pass") as HTMLInputElement).value;
  if (a.mode === "register") {
    a.name = ($("#au-name") as HTMLInputElement).value.trim();
    a.legalAccepted = ($("#au-legal") as HTMLInputElement).checked;
  }

  // Validation soignée côté client
  if (!a.email || !EMAIL_REGEX.test(a.email)) {
    a.error = "Merci de renseigner une adresse email valide (ex: contact@exemple.com).";
    return renderFn();
  }
  if (a.mode === "register" && (!a.name || a.name.length < 2)) {
    a.error = "Merci d'indiquer ton prénom (au moins 2 lettres) pour personnaliser ton atelier.";
    return renderFn();
  }
  if (!a.password || a.password.length < 8) {
    a.error = "Ton mot de passe doit comporter au moins 8 caractères pour sécuriser ton compte.";
    return renderFn();
  }
  if (a.mode === "register" && !a.legalAccepted) {
    a.error = "Merci d'accepter les conditions d'utilisation pour créer ton compte.";
    return renderFn();
  }

  a.error = null; a.busy = true; renderFn();
  try {
    const path = a.mode === "login" ? "/auth/login" : "/auth/register";
    let ref: string | undefined;
    try { ref = localStorage.getItem("wura_ref") || undefined; } catch {}
    const body = a.mode === "login" ? { email: a.email, password: a.password } : { email: a.email, password: a.password, name: a.name || undefined, ref };
    const res = await api<{ token: string; user: User; requiresVerification?: boolean; mockCode?: string }>(path, { method: "POST", body });
    // Compte créé : le parrainage est enregistré côté serveur, le code n'a plus à attendre ici.
    if (a.mode === "register") { try { localStorage.removeItem("wura_ref"); } catch {} }

    // Si le compte nécessite une confirmation par email
    if (res.requiresVerification) {
      a.busy = false;
      a.error = null;
      a.mode = "verify";
      if (res.mockCode) a.verificationCode = res.mockCode;
      return renderFn();
    }

    setAuthToken(res.token); state.user = res.user; state.draft.host = res.user.name;
    try { const me = await api<User>("/auth/me"); if (me.prefs) state.draft = { ...state.draft, ...(me.prefs as any) }; } catch {}
    a.busy = false; a.error = null;
    const next = state.authNext || "dashboard", tab = state.authTab ?? undefined;
    state.authNext = null; state.authTab = null;
    go(next, tab);
  } catch (err: any) {
    a.busy = false;
    a.error = userFriendlyMessage(err);
    renderFn();
  }
}

/** « Continuer avec Google » : le jeton de Google part au serveur, qui ouvre la session. */
export async function submitGoogle(credential: string): Promise<void> {
  const a = state.auth;
  a.busy = true; a.error = null; renderFn();
  let ref: string | undefined;
  try { ref = localStorage.getItem("wura_ref") || undefined; } catch {}
  try {
    const res = await api<{ token: string; user: User }>("/auth/google", { method: "POST", body: { credential, ref } });
    try { localStorage.removeItem("wura_ref"); } catch {}
    setAuthToken(res.token); state.user = res.user; state.draft.host = res.user.name;
    try { const me = await api<User>("/auth/me"); if (me.prefs) state.draft = { ...state.draft, ...(me.prefs as any) }; } catch {}
    a.busy = false; a.error = null;
    const next = state.authNext || "dashboard", tab = state.authTab ?? undefined;
    state.authNext = null; state.authTab = null;
    go(next, tab);
  } catch (err: any) {
    a.busy = false;
    a.error = userFriendlyMessage(err);
    renderFn();
  }
}

export async function submitVerifyEmail(): Promise<void> {
  const a = state.auth;
  const inp = $("#au-verify-code") as HTMLInputElement | null;
  const code = (inp ? inp.value : a.verificationCode || "").trim();
  if (!code || code.length < 4) {
    a.error = "Saisis le code de confirmation à 6 chiffres reçu dans ta boîte mail.";
    return renderFn();
  }
  a.busy = true; a.error = null; renderFn();
  try {
    const res = await api<{ token: string; user: User }>("/auth/verify-email", {
      method: "POST",
      body: { email: a.email, code },
    });
    setAuthToken(res.token);
    state.user = res.user;
    state.draft.host = res.user.name;
    try { const me = await api<User>("/auth/me"); if (me.prefs) state.draft = { ...state.draft, ...(me.prefs as any) }; } catch {}
    a.busy = false; a.error = null;
    const next = state.authNext || "dashboard", tab = state.authTab ?? undefined;
    state.authNext = null; state.authTab = null;
    go(next, tab);
  } catch (err: any) {
    a.busy = false;
    a.error = userFriendlyMessage(err);
    renderFn();
  }
}

export async function resendVerificationCode(): Promise<void> {
  const a = state.auth;
  if (!a.email) return;
  a.busy = true; a.error = null; renderFn();
  try {
    await api("/auth/resend-verification", { method: "POST", body: { email: a.email } });
    a.busy = false;
    a.verificationSent = true;
    renderFn();
  } catch (err: any) {
    a.busy = false;
    a.error = userFriendlyMessage(err);
    renderFn();
  }
}

export async function submitForgotPassword(): Promise<void> {
  const a = state.auth;
  a.email = ($("#au-email") as HTMLInputElement).value.trim();
  if (!a.email || !EMAIL_REGEX.test(a.email)) {
    a.error = "Merci de saisir une adresse email valide.";
    return renderFn();
  }
  a.error = null; a.busy = true; renderFn();
  try {
    await api("/auth/forgot-password", { method: "POST", body: { email: a.email } });
    a.busy = false; a.forgotSent = true; renderFn();
  } catch (err: any) {
    a.busy = false;
    a.error = userFriendlyMessage(err);
    renderFn();
  }
}
