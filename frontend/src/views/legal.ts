/* ---------- PAGES LÉGALES ----------
   Quatre documents distincts (confidentialité, CGU, cookies, remboursement), chacun sa propre
   route (#/confidentialite, #/cgu, #/cookies, #/remboursement) pour qu'ils soient partageables
   individuellement. LegalShell() porte la mise en page commune et l'avertissement : ces textes
   décrivent fidèlement ce que le code fait réellement, mais n'ont pas été relus par une juriste. */
import { whatsappLink } from "../lib/whatsapp";

const LAST_UPDATED = "28 septembre 2026";

const PAGES: { id: string; label: string }[] = [
  { id: "cgu", label: "Conditions d'utilisation" },
  { id: "confidentialite", label: "Confidentialité" },
  { id: "cookies", label: "Cookies" },
  { id: "remboursement", label: "Remboursement" },
];

export function LegalShell(current: string, title: string, body: string): string {
  const crosslinks = PAGES.filter((p) => p.id !== current)
    .map((p) => `<a href="#/${p.id}" data-go="${p.id}">${p.label}</a>`).join("");
  return `<div class="legal-wrap">
    <a href="#" class="legal-back" data-go="landing">← Retour</a>
    <h1>${title}</h1>
    <p class="legal-updated">Dernière mise à jour : ${LAST_UPDATED}</p>
    <div class="legal-notice">Ce document est rédigé de bonne foi et décrit fidèlement ce que le service fait réellement.
      Il ne remplace pas une relecture par une juriste, en particulier avant l'ouverture de paiements réels : traite-le comme un brouillon solide, pas un avis juridique.</div>
    ${body}
    <div class="legal-crosslinks">${crosslinks}</div>
  </div>`;
}

export function Footer(): string {
  const wa = whatsappLink("WhatsApp", "Bonjour, j'ai une question sur AI Studio for Girls.");
  return `<footer class="site-footer">
    <div>AI Studio for Girls, édité à titre individuel par Shanya Oniloude, Cotonou, Bénin. Contact : <a href="mailto:shanyaoniloude@gmail.com">shanyaoniloude@gmail.com</a>${wa ? ` · ${wa}` : ""}</div>
    <div class="sf-links">
      <a href="#/cgu" data-go="cgu">Conditions d'utilisation</a>
      <a href="#/confidentialite" data-go="confidentialite">Confidentialité</a>
      <a href="#/cookies" data-go="cookies">Cookies</a>
      <a href="#/remboursement" data-go="remboursement">Remboursement</a>
    </div>
  </footer>`;
}
