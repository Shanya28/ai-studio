import { authToken } from "../lib/api";
import { studioIcon } from "../lib/cards";

/** Page d'accueil (2 décembre 2026, « tellement publicitaire ») : plus de studio vedette, plus
    d'exemple de boutique, de grandes photos ni de « Gratuit pendant le lancement ». Une question,
    les cinq studios en liste, un lien pour se connecter. Toucher un studio mène à l'inscription,
    puis au studio choisi (start-studio, events.ts). */
const CHOICES: [id: string, label: string][] = [
  ["brand", "Ma marque"],
  ["event", "Une fête, une cérémonie"],
  ["beauty", "Ma routine beauté"],
  ["money", "Mon budget"],
  ["tech", "Mon CV, un entretien"],
];

export function Landing(): string {
  const loggedIn = Boolean(authToken());

  return `
  <header class="app-landing-header">
    <div class="logo">
      <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="32" height="32" style="border-radius:8px">
      <div class="logo-text"><b>Wura</b></div>
    </div>
    <div class="ld-head-actions">
      <button class="theme-btn" data-act="toggle-theme" title="Clair ou sombre" aria-label="Passer en clair ou en sombre">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
        </svg>
      </button>
      ${loggedIn
        ? `<button class="btn ghost sm" data-go="dashboard">Mes projets</button>`
        : `<button class="btn ghost sm" data-go="auth" data-auth-mode="login">Connexion</button>`}
    </div>
  </header>

  <main class="app-landing-main ld-simple">
    <h1>Que veux-tu créer ?</h1>
    <div class="ld-choices">
      ${CHOICES.map(([id, label]) => `<button class="ld-choice" data-act="start-studio" data-studio="${id}">
        <span class="ld-choice-ico" aria-hidden="true">${studioIcon(id)}</span>
        <span class="ld-choice-txt">${label}</span>
        <svg class="ld-choice-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </button>`).join("")}
    </div>
    ${loggedIn ? "" : `<button class="ld-login" data-go="auth" data-auth-mode="login">J'ai déjà un compte</button>`}

    <footer class="ld-foot">
      <nav class="ld-foot-links" aria-label="Liens utiles">
        <a href="#/aide" data-go="aide">Aide</a>
        <a href="#/cgu" data-go="cgu">CGU</a>
        <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a>
      </nav>
    </footer>
  </main>`;
}
