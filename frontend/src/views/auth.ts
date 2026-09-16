import { api, setAuthToken } from "../lib/api";
import type { User } from "../types";
import { state, esc, $, go, renderFn } from "../state";

/* ---------- AUTHENTIFICATION ---------- */
export function Auth(): string {
  const a = state.auth;
  return `<div class="shell" style="grid-template-columns:1fr"><main class="main" style="max-width:420px;margin:0 auto;padding-top:60px">
    <div class="logo" style="margin-bottom:26px"><b>AI Studio</b><span>for Girls</span></div>
    <h1 class="hi">${a.mode === "login" ? "Content de te revoir" : "Créer ton compte"}</h1>
    <p class="sub">${a.mode === "login" ? "Connecte-toi pour retrouver tes projets." : "Un compte gratuit pour sauvegarder tes projets."}</p>
    <div class="field">
      ${a.mode === "register" ? `<label for="au-name">Prénom</label><input class="inp" id="au-name" value="${esc(a.name)}" style="margin-bottom:12px">` : ""}
      <label for="au-email">Email</label><input class="inp" id="au-email" type="email" value="${esc(a.email)}" style="margin-bottom:12px">
      <label for="au-pass">Mot de passe</label><input class="inp" id="au-pass" type="password" value="${esc(a.password)}" placeholder="Huit caractères minimum">
      ${a.error ? `<p style="color:#A6555E;font-size:13.5px;margin-top:12px">${esc(a.error)}</p>` : ""}
      <button class="btn" id="au-submit" style="margin-top:18px" ${a.busy ? "disabled" : ""}>${a.busy ? "…" : a.mode === "login" ? "Se connecter" : "Créer mon compte"}</button><br>
      <button class="chip" id="au-switch" style="margin-top:14px">${a.mode === "login" ? "Pas encore de compte ? En créer un" : "Déjà un compte ? Se connecter"}</button>
    </div>
  </main></div>`;
}

export async function submitAuth(): Promise<void> {
  const a = state.auth;
  a.email = ($("#au-email") as HTMLInputElement).value.trim();
  a.password = ($("#au-pass") as HTMLInputElement).value;
  if (a.mode === "register") a.name = ($("#au-name") as HTMLInputElement).value.trim();
  if (!a.email || a.password.length < 8) { a.error = "Email valide et mot de passe de huit caractères minimum."; return renderFn(); }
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
