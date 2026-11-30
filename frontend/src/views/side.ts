import { getThemeDef } from "../lib/theme";
import { isStandalone } from "../lib/pwa";
import { whatsappUrl } from "../lib/whatsapp";
import { state, esc } from "../state";

/** Barre latérale repliable sur ordinateur : réduite, elle ne garde que les icônes. Le choix est une
    préférence de l'appareil (localStorage, wrappé : la page marche sans), posée en classe sur <html>
    pour survivre aux rendus sans en déclencher. */
const SIDE_KEY = "wura_side_collapsed";
function readCollapsed(): boolean {
  try { return localStorage.getItem(SIDE_KEY) === "1"; } catch { return false; }
}
if (typeof document !== "undefined") document.documentElement.classList.toggle("side-collapsed", readCollapsed());

export function toggleSide(): void {
  const on = !document.documentElement.classList.contains("side-collapsed");
  document.documentElement.classList.toggle("side-collapsed", on);
  try { localStorage.setItem(SIDE_KEY, on ? "1" : "0"); } catch { /* préférence perdue, sans gravité */ }
  document.querySelectorAll<HTMLElement>("[data-act=toggle-side]").forEach((b) => {
    b.setAttribute("aria-expanded", String(!on));
    b.setAttribute("aria-label", on ? "Déplier le menu" : "Replier le menu");
    b.title = on ? "Déplier le menu" : "Replier le menu";
  });
}

const svg = (body: string) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export function Side(a: string): string {
  const wa = whatsappUrl("Bonjour, j'ai besoin d'aide sur Wura.");
  const curTheme = getThemeDef();

  const icons: Record<string, string> = {
    dashboard: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z"/><path d="M9 21v-7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7"/></svg>`,
    create: svg(`<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>`),
    projects: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h4.5a2 2 0 0 1 1.4.6L12.5 6H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/></svg>`,
    inspirations: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    assets: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3" ry="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`,
    referral: svg(`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>`),
    aide: svg(`<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>`),
    subscription: svg(`<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>`),
    theme: svg(`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`),
    whatsapp: svg(`<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5Z"/>`),
    logout: svg(`<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>`),
    install: svg(`<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>`),
    profile: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  };

  const it = (k: string, l: string) => `<a href="#" class="${a === k ? "on" : ""}" data-go="${k}" title="${l}" aria-label="${l}">${icons[k]}<span class="side-label">${l}</span></a>`;
  const collapsed = readCollapsed();
  const toggleLabel = collapsed ? "Déplier le menu" : "Replier le menu";

  const mobTab = (k: string, label: string) => `
    <button class="mob-tab ${a === k ? "on" : ""}" data-go="${k}">
      ${icons[k]}
      <span>${label}</span>
    </button>`;

  return `
  <!-- SIDEBAR DESKTOP (à gauche sur grand écran) -->
  <aside class="side desktop-sidebar">
    <div class="side-head">
      <div class="logo" data-go="dashboard"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="34" height="34"><div class="logo-text side-label"><b>Wura</b><span>Maison de Création</span></div></div>
      <button class="side-toggle" data-act="toggle-side" aria-expanded="${!collapsed}" aria-label="${toggleLabel}" title="${toggleLabel}">${svg(`<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>`)}</button>
    </div>
    ${it("dashboard", "Accueil")}${it("create", "Studios")}${it("projects", "Mes projets")}
    ${it("inspirations", "Inspirations")}${it("referral", "Parrainage")}${it("aide", "Aide")}${it("profile", "Profil")}${it("subscription", "Abonnement")}
    ${!isStandalone() ? `<a href="#" data-act="install-pwa" title="Installer l'application" aria-label="Installer l'application">${icons.install}<span class="side-label">Installer l'application</span></a>` : ""}
    <a href="#" data-act="toggle-theme" title="Mode sombre" aria-label="Mode sombre">${icons.theme}<span class="side-label side-theme">Mode sombre<small>${curTheme.kind === "dark" ? "Activé" : "Coupé"}</small></span></a>
    ${wa ? `<a href="${wa}" target="_blank" rel="noopener" title="Aide sur WhatsApp" aria-label="Aide sur WhatsApp">${icons.whatsapp}<span class="side-label">Aide sur WhatsApp</span></a>` : ""}
    <a href="#" data-act="logout" title="Déconnexion" aria-label="Déconnexion">${icons.logout}<span class="side-label">Déconnexion</span></a>
    <div class="side-foot side-label"><b style="font-family:Fraunces,serif;font-weight:400">Astuce</b><br>Clique sur Ajuster en haut d'un projet pour modifier n'importe quel détail en une phrase.</div>
    <div class="side-legal side-label">
      <a href="#/aide" data-go="aide">Aide</a><a href="#/cgu" data-go="cgu">CGU</a><a href="#/confidentialite" data-go="confidentialite">Confidentialité</a></div></aside>

  <!-- BOTTOM BAR MOBILE (en bas sur smartphone, 5 onglets accessibles au pouce) -->
  <nav class="mobile-bottom-bar" aria-label="Navigation mobile">
    ${mobTab("dashboard", "Accueil")}
    ${mobTab("create", "Studios")}
    ${mobTab("projects", "Projets")}
    ${mobTab("inspirations", "Inspirations")}
    ${mobTab("profile", "Profil")}
  </nav>`;
}

