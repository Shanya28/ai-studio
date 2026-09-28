import { whatsappLink } from "../lib/whatsapp";

export function Side(a: string): string {
  const it = (k: string, l: string) => `<a href="#" class="${a === k ? "on" : ""}" data-go="${k}">${l}</a>`;
  return `<aside class="side"><div class="logo"><b>AI Studio</b><span>for Girls</span></div>
    ${it("dashboard", "Accueil")}${it("create", "Studios")}${it("projects", "Mes projets")}
    ${it("assets", "Mes créations")}${it("profile", "Profil")}${it("subscription", "Abonnement")}
    ${whatsappLink("Aide sur WhatsApp", "Bonjour, j'ai besoin d'aide sur AI Studio for Girls.")}
    <a href="#" data-act="logout">Déconnexion</a>
    <div class="side-foot"><b style="font-family:Fraunces,serif;font-weight:400">Astuce</b><br>Ouvre le ✦ en haut d'un projet pour demander un changement en une phrase à l'assistant.</div>
    <div style="font-size:11.5px;color:var(--gris);padding:0 12px;display:flex;gap:10px;flex-wrap:wrap">
      <a href="#/cgu" data-go="cgu" style="padding:0">CGU</a><a href="#/confidentialite" data-go="confidentialite" style="padding:0">Confidentialité</a></div></aside>`;
}
