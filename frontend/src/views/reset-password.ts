import { busyLabel } from "./auth";
import { api } from "../lib/api";
import { state, esc, $, renderFn } from "../state";

/* ---------- NOUVEAU MOT DE PASSE (#/reset-password?token=...) ----------
   Ouvert depuis le lien reçu par email, jamais de session requise : voir openResetPassword()
   dans state.ts et le court-circuit dans main.ts. */
export function ResetPassword(): string {
  const r = state.resetPassword;
  if (!r.token) return `<div class="auth-wrap"><main class="auth-form">
    <p class="sub">Lien invalide. <a href="#/auth" data-go="auth">Retourner à la connexion</a>.</p></main></div>`;
  if (r.done) return `<div class="auth-wrap"><main class="auth-form">
    <h1 class="hi">C'est fait</h1>
    <p class="sub">Ton mot de passe a été changé. Tu peux te connecter avec le nouveau.</p>
    <button class="btn" style="margin-top:18px" data-go="auth">Se connecter</button></main></div>`;
  return `<div class="auth-wrap"><main class="auth-form">
    <div class="logo" style="margin-bottom:26px"><img class="logo-mark logo-mark-lg" src="/icons/logo-mark.png" alt="Wura" width="44" height="44"><div class="logo-text"><b>Wura</b></div></div>
    <h1 class="hi">Choisis un nouveau mot de passe</h1>
    <div class="field">
      <label for="rp-pass">Mot de passe</label>
      <input class="inp" id="rp-pass" type="password" value="${esc(r.password)}" placeholder="Huit caractères minimum">
      ${r.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:12px">${esc(r.error)}</p>` : ""}
      <button class="btn" id="rp-submit" style="margin-top:18px" ${r.busy ? "disabled" : ""}>${r.busy ? busyLabel("Enregistrement…") : "Changer mon mot de passe"}</button>
    </div>
  </main></div>`;
}

export async function submitResetPassword(): Promise<void> {
  const r = state.resetPassword;
  r.password = ($("#rp-pass") as HTMLInputElement).value;
  if (r.password.length < 8) { r.error = "Huit caractères minimum."; return renderFn(); }
  r.error = null; r.busy = true; renderFn();
  try {
    await api("/auth/reset-password", { method: "POST", body: { token: r.token, password: r.password } });
    r.busy = false; r.done = true; renderFn();
  } catch (err: any) { r.busy = false; r.error = err.message || "Lien invalide ou expiré, refais une demande."; renderFn(); }
}
