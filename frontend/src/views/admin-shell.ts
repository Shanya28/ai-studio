/* ---------- ESPACE DE GESTION (compte admin) ----------
   Le compte admin ne voit pas l'appli des clientes : il arrive ici (render.ts le redirige) et
   navigue entre les pages de gestion. Pour essayer Wura comme une cliente, l'opératrice
   utilise un compte ordinaire. */

const ICON: Record<string, string> = {
  admin: `<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>`,
  "admin-retours": `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  "admin-missions": `<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`,
  "admin-paiements": `<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>`,
  "admin-comptes": `<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6"/>`,
  "admin-service": `<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`,
};
const PAGES: [string, string][] = [["admin", "Aperçu"], ["admin-retours", "Retours"], ["admin-missions", "Missions"], ["admin-comptes", "Comptes"], ["admin-service", "Service"], ["admin-paiements", "Paiements"]];
/* La barre du bas d'un téléphone tient cinq onglets : Paiements reste dans la barre latérale
   et sur l'aperçu. */
const MOBILE_PAGES = PAGES.filter(([k]) => k !== "admin-paiements");
const svg = (k: string) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

export function AdminShell(active: string, inner: string): string {
  return `<div class="shell">
  <aside class="side desktop-sidebar"><div class="logo" data-go="admin"><img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="34" height="34"><div class="logo-text"><b>Wura</b><span>Gestion</span></div></div>
    ${PAGES.map(([k, l]) => `<a href="#" class="${active === k ? "on" : ""}" data-go="${k}">${l}</a>`).join("")}
    <a href="#" data-act="logout">Déconnexion</a></aside>
  <main class="main">
    <div class="adm-top"><span class="adm-badge">Espace de gestion</span><button class="btn ghost sm adm-logout" data-act="logout">Déconnexion</button></div>
    ${inner}
  </main>
  <nav class="mobile-bottom-bar" aria-label="Navigation de gestion">
    ${MOBILE_PAGES.map(([k, l]) => `<button class="mob-tab ${active === k ? "on" : ""}" data-go="${k}">${svg(k)}<span>${l}</span></button>`).join("")}
  </nav></div>`;
}
