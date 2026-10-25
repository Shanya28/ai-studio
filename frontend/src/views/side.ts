import { getThemeDef } from "../lib/theme";
import { isSoundEnabled } from "../lib/sound";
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
    inspirations: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    assets: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3" ry="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  };

  const mobTab = (k: string, label: string) => `
    <button class="mob-tab ${a === k ? "on" : ""}" data-go="${k}">
      ${icons[k]}
      <span>${label}</span>
    </button>`;

  return `
  <!-- SIDEBAR DESKTOP (à gauche sur grand écran) -->
  <aside class="side desktop-sidebar"><div class="logo" data-go="dashboard"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="34" height="34"><div class="logo-text"><b>Wura</b><span>Maison de Création</span></div></div>
    ${it("dashboard", "Accueil")}${it("create", "Studios")}${it("projects", "Mes projets")}
    ${it("inspirations", "Inspirations")}${it("referral", "Parrainage")}${it("aide", "Centre d'aide")}${it("profile", "Profil")}${it("subscription", "Abonnement")}
    ${!isStandalone() ? '<button class="btn ghost sm" data-act="install-pwa" style="margin:10px 12px;display:flex;align-items:center;gap:6px">Installer l\'application</button>' : ""}
    <a href="#" data-act="toggle-sound" style="display:flex;align-items:center;justify-content:space-between"><span>Sons de l'Atelier</span><small class="pill" style="font-size:10.5px;padding:2px 8px;background:${isSoundEnabled() ? "rgba(46,125,50,0.12)" : "rgba(126,111,113,0.12)"};color:${isSoundEnabled() ? "#2E7D32" : "var(--gris)"}">${isSoundEnabled() ? "Activés" : "Coupés"}</small></a>
    <a href="#" data-act="toggle-theme" style="display:flex;align-items:center;justify-content:space-between"><span>Mode sombre</span><small style="font-size:11px;color:var(--bois-fonce);font-weight:500">${curTheme.kind === "dark" ? "Activé" : "Coupé"}</small></a>
    ${whatsappLink("Aide sur WhatsApp", "Bonjour, j'ai besoin d'aide sur Wura.")}
    <a href="#" data-act="logout">Déconnexion</a>
    <div class="side-foot"><b style="font-family:Fraunces,serif;font-weight:400">Astuce</b><br>Clique sur Ajuster en haut d'un projet pour modifier n'importe quel détail en une phrase.</div>
    <div style="font-size:11.5px;color:var(--gris);padding:0 12px;display:flex;gap:10px;flex-wrap:wrap">
      <a href="#/aide" data-go="aide" style="padding:0">Aide</a><a href="#/cgu" data-go="cgu" style="padding:0">CGU</a><a href="#/confidentialite" data-go="confidentialite" style="padding:0">Confidentialité</a></div></aside>

  <!-- BOTTOM BAR MOBILE (en bas sur smartphone, 5 onglets accessibles au pouce) -->
  <nav class="mobile-bottom-bar" aria-label="Navigation mobile">
    ${mobTab("dashboard", "Accueil")}
    ${mobTab("create", "Studios")}
    ${mobTab("projects", "Projets")}
    ${mobTab("inspirations", "Inspirations")}
    ${mobTab("profile", "Profil")}
  </nav>`;
}

