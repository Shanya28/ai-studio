import { authToken } from "../lib/api";
import { studioThumbnail } from "../lib/cards";
import { isSoundEnabled } from "../lib/sound";
import type { PublicInvite } from "../types";
import { BrandLinkInBio } from "./brandLinkBio";

/** Exemple affiché sur l'accueil, présenté comme tel : une boutique rendue par le même code que
    celles des clientes (views/brandLinkBio.ts). Sa photo est une photo fixe de l'interface
    (atelier de tissus, générée par nous, voir CLAUDE.md), d'où une marque d'accessoires en pagne. */
const EXAMPLE_SHOP: PublicInvite = {
  title: "Maison Adjoa", studio: "brand", palette: "rose-or", date: null, time: null, place: null,
  invitation: null, photo: "/images/ui/brand.jpg", branding: true, theme: null, host: null, responded: 0,
  tagline: "Le pagne, en version douce.",
  bio: "Sacs, foulards et pochettes cousus à Cotonou, en petite série. Commande sur WhatsApp, livraison au Bénin.",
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
  ["event", "Fêtes et cérémonies", "Invitation, budget, courses, dot et pagne"],
  ["beauty", "Beauté", "Routine peau et cheveux, looks, nail art"],
  ["money", "Budget", "Budget du mois, rentabilité, épargne"],
  ["tech", "Carrière", "CV, lettre et préparation d'entretien"],
];

export function Landing(): string {
  const loggedIn = Boolean(authToken());
  const soundOn = isSoundEnabled();

  return `
  <!-- HEADER MOBILE ÉPURÉ RESPECTANT LE HAUT DE L'APPAREIL -->
  <header class="app-landing-header">
    <div class="logo">
      <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="32" height="32" style="border-radius:8px">
      <div class="logo-text"><b>Wura</b><span>Maison de Création</span></div>
    </div>
    <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
      <button class="sound-btn ${soundOn ? "is-active" : "is-muted"}" data-act="toggle-sound" title="${soundOn ? "Sons activés (cliquer pour couper)" : "Sons coupés (cliquer pour activer)"}" style="background:${soundOn ? "rgba(46,125,50,0.08)" : "none"};border:1px solid ${soundOn ? "rgba(46,125,50,0.25)" : "transparent"};border-radius:50%;cursor:pointer;padding:6px;display:flex;align-items:center;color:${soundOn ? "#2E7D32" : "var(--gris)"};transition:all .15s" aria-label="Sons">
        ${soundOn ? `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
        ` : `
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <line x1="23" y1="9" x2="17" y2="15"/>
            <line x1="17" y1="9" x2="23" y2="15"/>
          </svg>
        `}
      </button>
      <button class="theme-btn" data-act="open-theme-picker" title="Thème" style="background:none;border:none;cursor:pointer;padding:6px;display:flex;align-items:center;color:inherit" aria-label="Thème">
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
    <section class="ld-hero">
      <span class="ld-eyebrow">Brand Studio</span>
      <h1>Ta marque, prête à vendre en quelques minutes</h1>
      <p>Décris ton idée en une phrase. Wura te propose un nom, un logo et tes couleurs, calcule le prix de ta collection, prépare ton packaging et te donne une boutique à partager sur WhatsApp et Instagram.</p>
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
      <p class="ld-caption">Exemple : la boutique d'une créatrice d'accessoires en pagne, faite avec Wura.</p>
    </section>

    <section class="ld-steps">
      <h2>Ce que tu obtiens</h2>
      <ol>
        <li><b>Un nom et un slogan</b><span>Trois propositions, avec pourquoi chacune marche.</span></li>
        <li><b>Ton logo et tes couleurs</b><span>Une charte simple, avec les codes à donner à ton imprimeur.</span></li>
        <li><b>Les prix de ta collection</b><span>En FCFA, avec ton packaging et ton plan de lancement.</span></li>
        <li><b>Ta boutique en ligne</b><span>Une page à mettre dans ta bio, où l'on commande sur ton WhatsApp.</span></li>
      </ol>
    </section>

    <section class="ld-more">
      <h2>Wura t'aide aussi pour</h2>
      ${OTHER_STUDIOS.map(([id, name, line]) => `<div class="landing-studio-bar" data-act="open-studio-info" data-studio="${id}" role="button" tabindex="0">
        ${studioThumbnail(id, 44, "50%")}
        <div style="flex:1;min-width:0"><b>${name}</b><span>${line}</span></div>
        <span class="ld-more-arrow" aria-hidden="true">→</span>
      </div>`).join("")}
    </section>

    <!-- PIED DE PAGE DISCRET -->
    <div style="text-align:center;margin-top:28px">
      <div style="display:flex;gap:12px;justify-content:center;font-size:12px;color:var(--gris)">
        <a href="#/aide" data-go="aide" style="color:inherit;text-decoration:none">Centre d'aide</a> ·
        <a href="#/cgu" data-go="cgu" style="color:inherit;text-decoration:none">CGU</a> ·
        <a href="#/confidentialite" data-go="confidentialite" style="color:inherit;text-decoration:none">Confidentialité</a>
      </div>
      <p style="font-size:11px;color:var(--bois-fonce);margin:10px 0 0;font-style:italic">
        Wura · Maison de Création
      </p>
    </div>
  </main>`;
}
