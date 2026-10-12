import { getThemeDef } from "../lib/theme";
import { isStandalone } from "../lib/pwa";
import { whatsappLink, whatsappUrl } from "../lib/whatsapp";
import { state, esc } from "../state";

export function Side(a: string): string {
  const it = (k: string, l: string) => `<a href="#" class="${a === k ? "on" : ""}" data-go="${k}">${l}</a>`;
  const wa = whatsappUrl("Bonjour, j'ai besoin d'aide sur Wura.");
  const curTheme = getThemeDef();

  const icons: Record<string, string> = {
    dashboard: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z"/><path d="M9 21v-7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7"/></svg>`,
    create: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.5 5.5L20 11l-4.5 4 1.5 6-5-3.5-5 3.5 1.5-6L4 11l5.5-2.5L12 3Z"/></svg>`,
    projects: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h4.5a2 2 0 0 1 1.4.6L12.5 6H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/></svg>`,
    assets: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3" ry="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  };

  const mobTab = (k: string, label: string) => `
    <button class="mob-tab ${a === k ? "on" : ""}" data-go="${k}">
      ${icons[k]}
      <span>${label}</span>
    </button>`;

  return `
  <!-- HEADER MOBILE (en haut sur smartphone) -->
  <header class="mobile-topbar">
    <div class="logo" data-go="dashboard"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="28" height="28"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
    <div class="mobile-topbar-actions">
      <button class="sound-btn" data-act="toggle-sound" title="Sons de l'application" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Sons"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>
      <button class="theme-btn" data-act="open-theme-picker" title="Changer de thème (${esc(curTheme.name)})" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Thème"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg></button>
      <button class="help-top-btn" data-go="aide" title="Centre d'aide & FAQ" style="background:none;border:none;cursor:pointer;padding:4px;display:flex;align-items:center;color:inherit" aria-label="Aide"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></button>
      ${!isStandalone() ? '<button class="pwa-install-pill" data-act="install-pwa" style="background:var(--rose);color:#fff;border:none;padding:5px 11px;border-radius:12px;font-size:11px;font-weight:600;display:flex;align-items:center;gap:4px">Installer</button>' : ""}
      ${state.billing?.plan === "creator" ? '<span class="pill" style="font-size:11px">Créatrice</span>' : ""}
      ${wa ? `<a href="${wa}" target="_blank" rel="noopener" class="mobile-wa-btn" title="Aide WhatsApp" aria-label="Aide sur WhatsApp"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg></a>` : ""}
    </div>
  </header>

  <!-- SIDEBAR DESKTOP (à gauche sur grand écran) -->
  <aside class="side desktop-sidebar"><div class="logo" data-go="dashboard"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="34" height="34"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
    ${it("dashboard", "Accueil")}${it("create", "Studios")}${it("projects", "Mes projets")}
    ${it("inspirations", "Inspirations")}${it("referral", "Parrainage")}${it("aide", "Centre d'aide")}${it("profile", "Profil")}${it("subscription", "Abonnement")}
    ${!isStandalone() ? '<button class="btn ghost sm" data-act="install-pwa" style="margin:10px 12px;display:flex;align-items:center;gap:6px">Installer l\'application</button>' : ""}
    <a href="#" data-act="toggle-sound">Sons de l'application</a>
    <a href="#" data-act="open-theme-picker" style="display:flex;align-items:center;justify-content:space-between"><span>Thèmes d'affichage</span><small style="font-size:11px;color:var(--bois-fonce);font-weight:500">${esc(curTheme.name)}</small></a>
    ${whatsappLink("Aide sur WhatsApp", "Bonjour, j'ai besoin d'aide sur Wura.")}
    <a href="#" data-act="logout">Déconnexion</a>
    <div class="side-foot"><b style="font-family:Fraunces,serif;font-weight:400">Astuce</b><br>Clique sur Ajuster en haut d'un projet pour modifier n'importe quel détail en une phrase.</div>
    <div style="font-size:11.5px;color:var(--gris);padding:0 12px;display:flex;gap:10px;flex-wrap:wrap">
      <a href="#/aide" data-go="aide" style="padding:0">Aide</a><a href="#/cgu" data-go="cgu" style="padding:0">CGU</a><a href="#/confidentialite" data-go="confidentialite" style="padding:0">Confidentialité</a></div></aside>

  <!-- BOTTOM BAR MOBILE (en bas sur smartphone) -->
  <nav class="mobile-bottom-bar" aria-label="Navigation mobile">
    ${mobTab("dashboard", "Accueil")}
    ${mobTab("create", "Studios")}
    ${mobTab("projects", "Projets")}
    ${mobTab("profile", "Profil")}
  </nav>`;
}

