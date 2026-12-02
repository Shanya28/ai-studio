import { authToken } from "../lib/api";
import { UI_PHOTO } from "../lib/cards";

/** Page d'accueil (2 décembre 2026, « tellement publicitaire ») : plus de studio vedette, plus
    d'exemple de boutique ni de « Gratuit pendant le lancement ». Une question, les cinq studios en
    photos carrées avec un seul mot dessous, « Connexion » en haut à droite (seul accès à la
    connexion). Toucher une photo ouvre le
    panneau du studio (lib/studioInfo.ts) : ce qu'elle obtient, puis Commencer, qui seul mène à
    l'inscription. */
const CHOICES: [id: keyof typeof UI_PHOTO, label: string, aria: string][] = [
  ["brand", "Marque", "Créer ma marque"],
  ["event", "Événement", "Organiser un événement ou une cérémonie"],
  ["beauty", "Beauté", "Ma routine beauté"],
  ["money", "Finances", "Mes finances : budget, épargne"],
  ["tech", "Carrière", "Ma carrière : CV, entretien"],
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
    <h1>Qu'est-ce qu'on prépare ?</h1>
    <div class="ld-tiles">
      ${CHOICES.map(([id, label, aria]) => `<button class="ld-tile" data-act="open-studio-info" data-studio="${id}" aria-label="${aria}">
        <img src="${UI_PHOTO[id]}" alt="" loading="lazy">
        <span>${label}</span>
      </button>`).join("")}
    </div>

    <footer class="ld-foot">
      <nav class="ld-foot-links" aria-label="Liens utiles">
        <a href="#/aide" data-go="aide">Aide</a>
        <a href="#/cgu" data-go="cgu">CGU</a>
        <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a>
      </nav>
    </footer>
  </main>`;
}
