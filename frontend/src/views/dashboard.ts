import type { Project } from "../types";
import { PALETTES } from "../lib/palettes";
import { logoCard, BRAND_PHOTO } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { state, esc } from "../state";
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

/** Page Créer : le « + » donne la main pour écrire, rien d'autre (29 décembre 2026). Une question,
    un grand champ où le curseur est déjà posé quand on arrive par le bouton (focusIdea,
    events.ts), un nom facultatif, un bouton. Pas de bandeau ni de salutation : ils poussaient le
    champ sous le milieu de l'écran, sous le clavier. */
export function Dashboard(): string {
  const latest = [...(state.projects || [])].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime(),
  )[0];

  return `<div class="shell">${Side("dashboard")}<main class="main cw">
    <h1 class="cw-q"><label for="mir-input">Quelle marque veux-tu créer ?</label></h1>
    <textarea id="mir-input" class="cw-text" rows="4" placeholder="Raconte ton idée : ce que tu vends, à qui, ton style...">${esc(state.draft.text)}</textarea>
    <input class="cw-name" id="f-title" value="${esc(state.draft.title)}" maxlength="60" placeholder="Son nom, si tu en as déjà un" aria-label="Nom de la marque, facultatif">
    <div class="cw-row">
      <button class="btn" id="mir-submit">Créer ma marque</button>
      <button class="mic-btn" data-act="voice-input" data-target="mir-input" title="Dicter au micro" aria-label="Dicter au micro"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>
    </div>
    <p class="cw-links"><a href="#/inspirations" data-go="inspirations">Des idées pour commencer</a>${latest
      ? `<button data-open="${latest.id}">Reprendre ${esc(latest.title)}</button>` : ""}</p>
  </main></div>`;
}
