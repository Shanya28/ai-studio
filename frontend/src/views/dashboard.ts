import type { Project } from "../types";
import { PALETTES, typeLabel } from "../lib/palettes";
import { logoCard, BRAND_PHOTO } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { state, esc, relativeTime } from "../state";
import { Side } from "./side";

export interface AssetTile { n: string; s: string; v: string; id: string; tab: string; }

/** Créations d'un projet : le logo et les photos réellement générées (ou leur case « non
    générée », sans bouton : ces vignettes ouvrent le projet, on régénère depuis lui). */
export function assetsOf(p: Project): AssetTile[] {
  const m = p.modules, first = m.products?.products?.[0];
  const tile = (n: string, key: string, tab: string, alt: string): AssetTile => ({ n, s: p.title, v: photo(p, key, alt, { regen: false }), id: p.id, tab });
  return [
    { n: "Logo", s: p.title, v: logoCard(p.title, PALETTES[p.palette].c, m.visual?.logo || "wordmark", 200, photoUrl(p, "brand")), id: p.id, tab: "identite" },
    ...(m.packaging ? [tile("Packaging", "packaging", "produits", `Packaging de ${p.title}`)] : []),
    ...(first ? [tile(first.name, "product", "produits", `Photo produit : ${first.name}`)] : []),
    ...(m.social ? [tile("Instagram", "social", "lancement", `Visuel de publication pour ${p.title}`)] : []),
  ];
}

/* ---------- DASHBOARD ---------- */
/** Photo qui représente un projet sur l'accueil : la première photo générée qui existe, sinon la
    photo fixe de l'appli. Jamais la case « non générée » ici : la vignette ne sert qu'à reconnaître. */
export const COVER_KEYS = ["brand", "packaging", "product", "social"];
export function coverOf(p: Project): string {
  const url = COVER_KEYS.map(k => photoUrl(p, k)).find(Boolean);
  return `<img src="${esc(url || BRAND_PHOTO)}" alt="" loading="lazy">`;
}

export function Dashboard(): string {
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const userName = state.user?.name || "";
  const greeting = userName ? `${hello} ${esc(userName)}` : hello;
  const day = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const today = day.charAt(0).toUpperCase() + day.slice(1);

  const projects = state.projects || [];
  // L'accueil ne montre que le dernier projet touché (« Reprendre ») ; la liste complète vit
  // dans l'onglet Projets, pour que les deux écrans ne se répètent pas.
  const latest = [...projects].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime(),
  )[0];

  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="mobile-app-header">
      <div class="logo" data-go="dashboard">
        <img class="logo-mark" src="/icons/logo-mark.png" alt="Wura" width="28" height="28">
        <div class="logo-text"><b>Wura</b></div>
      </div>
    </div>

    <section class="dash-hero${latest ? "" : " dash-hero-tall"}">
      <img class="dash-hero-mark" src="/icons/logo-mark.png" alt="" aria-hidden="true">
      <p class="dash-date">${esc(today)}</p>
      <h1>${greeting}</h1>
    </section>

    <div class="mir-card mir-hero">
      <label class="mir-heading" for="mir-input">Quelle marque veux-tu créer ?</label>
      <textarea id="mir-input" rows="${state.draft.text.length > 70 ? 6 : 2}" placeholder="Ex : je lance ma marque de bijoux en perles">${esc(state.draft.text)}</textarea>
      <input class="inp" id="f-title" value="${esc(state.draft.title)}" maxlength="60" placeholder="Son nom, si tu en as déjà un" aria-label="Nom de la marque, facultatif">
      <div class="mir-row">
        <button class="btn" id="mir-submit" style="flex:1">Créer</button>
        <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter au micro" aria-label="Micro"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
      </div>
      <p class="mir-ideas"><a href="#/inspirations" data-go="inspirations">Des idées pour commencer</a></p>
    </div>

    ${latest ? `
      <section class="dash-recent">
        <h2 class="dash-recent-title">Reprendre</h2>
        <button class="dash-proj dash-resume" data-open="${latest.id}">
          <span class="dash-cover">${coverOf(latest)}</span>
          <span class="dash-txt"><b>${esc(latest.title)}</b><small>${esc(typeLabel(latest.type))} · ${relativeTime(latest.updatedAt || latest.createdAt)}</small></span>
        </button>
      </section>
    ` : ""}
  </main></div>`;
}
