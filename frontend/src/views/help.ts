import { authToken } from "../lib/api";
import { Side } from "./side";
import { whatsappUrl } from "../lib/whatsapp";

/** Page Aide : une personne à joindre, et une seule chose que l'écran ne dit nulle part ailleurs
    (Wura n'encaisse jamais d'argent : la peur de l'arnaque freine le paiement à distance).
    Pas de FAQ ni de mode d'emploi : tout le reste se voit dans l'appli, et un écran qui a besoin
    d'explication se corrige (retours de test du 30 octobre 2026). */
export function Help(): string {
  const loggedIn = Boolean(authToken());
  const wa = whatsappUrl("Bonjour, j'ai une question sur Wura.");

  const content = `
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour
    </button>
    <h1 class="hi" style="margin:0 0 18px">Aide</h1>

    <div class="card" style="padding:22px 20px;border-radius:18px">
      <h2 style="font-size:19px;margin:0 0 6px">Une question, un souci ?</h2>
      <p style="font-size:14px;color:var(--gris);margin:0 0 16px">Une personne te répond sur WhatsApp, depuis Cotonou.</p>
      <div style="display:flex;flex-direction:column;gap:10px;max-width:320px">
        ${wa ? `<a href="${wa}" target="_blank" rel="noopener" class="btn" style="text-decoration:none;justify-content:center">Écrire sur WhatsApp</a>` : ""}
        <a href="mailto:shanyaoniloude@gmail.com?subject=Question sur Wura" class="btn ghost sm" style="text-decoration:none;justify-content:center">Envoyer un courriel</a>
      </div>
    </div>

    <div class="card" style="padding:18px 20px;border-radius:18px;margin-top:14px;background:var(--fond-carte-subtil)">
      <b style="font-size:14px">Bon à savoir</b>
      <p style="font-size:14px;margin:6px 0 0">Wura n'encaisse jamais d'argent pour toi. Les cotisations, les commandes et les acomptes passent directement entre toi et tes proches ou tes clientes.</p>
    </div>

    <div style="margin-top:26px;display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px">
      <a href="#/cgu" data-go="cgu">Conditions d'utilisation</a>
      <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a>
      <a href="#/cookies" data-go="cookies">Cookies</a>
      <a href="#/remboursement" data-go="remboursement">Remboursement</a>
    </div>
  `;

  if (loggedIn) return `<div class="shell">${Side("aide")}<main class="main">${content}</main></div>`;
  return `
    <header class="app-landing-header">
      <div class="logo" data-go="landing"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="30" height="30"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
      <div style="display:flex;gap:10px;align-items:center">
        <button class="btn ghost sm" data-go="landing">Accueil</button>
        <button class="btn ghost sm" data-go="auth">Connexion</button>
      </div>
    </header>
    <main class="app-landing-main" style="max-width:640px;margin:0 auto;padding:24px 16px">${content}</main>`;
}
