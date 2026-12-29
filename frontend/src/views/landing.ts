import { authToken } from "../lib/api";
import { BRAND_PHOTO } from "../lib/cards";

/** Page d'accueil. Depuis le 29 décembre 2026 Wura ne fait plus qu'une chose, créer une marque :
    une phrase, ce qu'on obtient vraiment (rien que le code ne produise), un bouton. Pas de
    slogan publicitaire, pas d'exemple de résultat ni de témoignage (retour du 2 décembre 2026,
    « tellement publicitaire »). */
const POINTS = [
  "Un nom, un slogan, un logo et tes couleurs",
  "Les prix conseillés de ta collection, en FCFA",
  "Des photos de ton packaging et de tes produits",
  "Une boutique à partager sur WhatsApp",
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
    <div class="ld-brand">
      <img class="ld-photo" src="${BRAND_PHOTO}" alt="">
      <div class="ld-say">
        <h1>Crée ta marque</h1>
        <p class="ld-lead">Décris ce que tu veux vendre, avec tes mots. Wura te prépare :</p>
        <ul class="ld-points">${POINTS.map((p) => `<li>${p}</li>`).join("")}</ul>
        <button class="btn ld-go" data-act="start-brand">Commencer</button>
      </div>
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
