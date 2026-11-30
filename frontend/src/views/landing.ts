import { authToken } from "../lib/api";
import { studioThumbnail } from "../lib/cards";
import type { PublicInvite } from "../types";
import { BrandLinkInBio } from "./brandLinkBio";

/** Exemple affiché sur l'accueil, présenté comme tel : une boutique rendue par le même code que
    celles des clientes (views/brandLinkBio.ts). Sa photo est une photo fixe de l'interface
    (atelier de tissus, générée par nous, voir CLAUDE.md), d'où une marque d'accessoires en pagne. */
const EXAMPLE_SHOP: PublicInvite = {
  title: "Maison Adjoa", studio: "brand", palette: "rose-or", date: null, time: null, place: null,
  invitation: null, photo: "/images/ui/brand.jpg", branding: true, theme: null, host: null, responded: 0,
  tagline: "Le pagne, en version douce.",
  bio: "Sacs et foulards en pagne, cousus à Cotonou.",
  photos: { brand: "/images/ui/brand.jpg", product: null, packaging: null, social: null },
  products: [
    { name: "Sac cabas wax", price: 18000, note: "Doublé coton, poche intérieure" },
    { name: "Foulard soie et wax", price: 9500, note: "90 × 90 cm" },
  ],
  strategy: { valeurs: ["Fait main", "Petite série", "Prix juste"] },
  contactPhone: null,
  logoUrl: "/images/ui/maison-adjoa-logo.svg",
};

const OTHER_STUDIOS: [string, string, string][] = [
  ["event", "Fêtes et cérémonies", "Invitation, budget, dot"],
  ["beauty", "Beauté", "Peau, cheveux, ongles"],
  ["money", "Budget", "Budget du mois, épargne"],
  ["tech", "Carrière", "CV, entretien"],
];

export function Landing(): string {
  const loggedIn = Boolean(authToken());

  return `
  <!-- HEADER MOBILE ÉPURÉ RESPECTANT LE HAUT DE L'APPAREIL -->
  <header class="app-landing-header">
    <div class="logo">
      <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="32" height="32" style="border-radius:8px">
      <div class="logo-text"><b>Wura</b><span>Maison de Création</span></div>
    </div>
    <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
      <button class="theme-btn" data-act="toggle-theme" title="Clair ou sombre" style="background:none;border:none;cursor:pointer;padding:6px;display:flex;align-items:center;color:inherit" aria-label="Passer en clair ou en sombre">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
        </svg>
      </button>
      ${loggedIn ? `
        <button class="btn ghost sm" data-go="dashboard" style="padding:7px 12px;font-size:12.5px;border-radius:20px;font-weight:600">Mon Atelier →</button>
      ` : `
        <button class="btn ghost sm" data-go="auth" data-auth-mode="login" style="padding:7px 12px;font-size:12.5px;border-radius:20px">Connexion</button>
      `}
    </div>
  </header>

  <main class="app-landing-main">
    <div class="ld-top">
    <section class="ld-hero">
      <span class="ld-eyebrow">Brand Studio</span>
      <h1>Ta marque, prête à vendre</h1>
      <p>Une phrase sur ton idée, et tu repars avec un nom, un logo, tes prix et ta boutique WhatsApp.</p>
      <div class="ld-cta">
        <button class="btn" data-act="start-studio" data-studio="brand">Créer ma marque</button>
        ${loggedIn
          ? `<button class="btn ghost" data-go="dashboard">Mes projets</button>`
          : `<button class="btn ghost" data-go="auth" data-auth-mode="login">J'ai déjà un compte</button>`}
      </div>
      <small>Gratuit pendant le lancement</small>
    </section>

    <section class="ld-example" aria-label="Exemple de boutique créée avec Wura">
      <div class="ld-phone">${BrandLinkInBio(EXAMPLE_SHOP, false, "embed")}</div>
      <p class="ld-caption">Exemple de boutique faite avec Wura</p>
    </section>
    </div>

    <section class="ld-steps">
      <h2>Ce que tu obtiens</h2>
      <ol>
        <li><b>Un nom et un slogan</b></li>
        <li><b>Ton logo et tes couleurs</b></li>
        <li><b>Les prix de ta collection, en FCFA</b></li>
        <li><b>Ta boutique, commandes sur WhatsApp</b></li>
      </ol>
    </section>

    <section class="ld-more">
      <h2>Wura t'aide aussi pour</h2>
      <div class="ld-more-list">
      ${OTHER_STUDIOS.map(([id, name, line]) => `<div class="landing-studio-bar" data-act="open-studio-info" data-studio="${id}" role="button" tabindex="0">
        ${studioThumbnail(id, 44, "50%")}
        <div style="flex:1;min-width:0"><b>${name}</b><span>${line}</span></div>
        <span class="ld-more-arrow" aria-hidden="true">→</span>
      </div>`).join("")}
      </div>
    </section>

    <!-- PIED DE PAGE DISCRET -->
    <div style="text-align:center;margin-top:28px">
      <div style="display:flex;gap:12px;justify-content:center;font-size:12px;color:var(--gris)">
        <a href="#/aide" data-go="aide" style="color:inherit;text-decoration:none">Aide</a> ·
        <a href="#/cgu" data-go="cgu" style="color:inherit;text-decoration:none">CGU</a> ·
        <a href="#/confidentialite" data-go="confidentialite" style="color:inherit;text-decoration:none">Confidentialité</a>
      </div>
      <p style="font-size:11px;color:var(--bois-fonce);margin:10px 0 0;font-style:italic">
        Wura · Maison de Création
      </p>
    </div>
  </main>`;
}
