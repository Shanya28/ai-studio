import type { PaletteKey, Project } from "../types";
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

/** Ambiances proposées : le mot part tel quel dans la demande faite au modèle (briefContext). */
const VIBES = ["Élégant", "Doux", "Coloré", "Naturel", "Luxe", "Fun"];

/** Couleurs de fond de la page Créer, pour la palette choisie ou celles de Wura. */
export function camColors(key: PaletteKey | null | undefined): [string, string] {
  return key ? [PALETTES[key].c[2]!, PALETTES[key].c[4]!] : ["#7A4A50", "#2B1F22"];
}

const ic = (body: string) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

function strip(): string {
  const d = state.draft;
  if (state.camTool === "style") {
    return [["", "Wura choisit"], ...VIBES.map((v) => [v, v])].map(([v, l]) =>
      `<button class="cam-chip ${(d.pickVibe || "") === v ? "on" : ""}" data-cam-vibe="${v}">${l}</button>`).join("");
  }
  return `<button class="cam-pal ${d.pickPalette ? "" : "on"}" data-cam-pal=""><i class="cam-auto">${ic(`<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 3v4h-4"/>`)}</i><span>Wura choisit</span></button>`
    + (Object.keys(PALETTES) as PaletteKey[]).map((k) => {
      const { name, c } = PALETTES[k];
      return `<button class="cam-pal ${d.pickPalette === k ? "on" : ""}" data-cam-pal="${k}"><i style="background:conic-gradient(${c[1]} 0 25%,${c[2]} 0 50%,${c[4]} 0 75%,${c[0]} 0)"></i><span>${esc(name)}</span></button>`;
    }).join("");
}

/** Page Créer, pensée comme la caméra de TikTok (idée de l'opératrice, 29 décembre 2026) : plein
    écran, les outils sur le côté, une rangée à faire glisser, un gros bouton rond. Chaque bouton
    agit vraiment : la voix dicte l'idée, les couleurs et le style partent avec la demande
    (submitIdea, create.ts). Rien de décoratif, et rien d'obligatoire à part l'idée. */
export function Dashboard(): string {
  const d = state.draft, [a, b] = camColors(d.pickPalette);
  const latest = [...(state.projects || [])].sort((x, y) =>
    new Date(y.updatedAt || y.createdAt || 0).getTime() - new Date(x.updatedAt || x.createdAt || 0).getTime(),
  )[0];
  const tool = (key: "couleurs" | "style", label: string, icon: string) =>
    `<button class="cam-tool ${state.camTool === key ? "on" : ""}" data-cam-tool="${key}">${ic(icon)}<span>${label}</span></button>`;

  return `<div class="shell">${Side("dashboard")}<main class="main cam-main"><div class="cam" style="--cam-a:${a};--cam-b:${b}">
    <div class="cam-top">
      <button class="cam-x" data-go="projects" aria-label="Fermer">${ic(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`)}</button>
      <input class="cam-name" id="f-title" value="${esc(d.title)}" maxlength="60" placeholder="+ Nom de ta marque" aria-label="Nom de la marque, facultatif">
      <button class="cam-ok" data-act="cam-ok">OK</button>
    </div>
    <div class="cam-mid">
      <textarea id="mir-input" class="cam-text" rows="3" aria-label="Ton idée de marque" placeholder="Touche ici et raconte ta marque">${esc(d.text)}</textarea>
      <div class="cam-tools">
        <button class="cam-tool cam-mic" data-act="voice-input" data-target="mir-input">${ic(`<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>`)}<span>Voix</span></button>
        ${tool("couleurs", "Couleurs", `<circle cx="9" cy="9" r="6"/><circle cx="15" cy="15" r="6"/>`)}
        ${tool("style", "Style", `<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h2"/><path d="M10 17h10"/><circle cx="8" cy="17" r="2"/>`)}
      </div>
    </div>
    <div class="cam-strip" id="cam-strip">${strip()}</div>
    <div class="cam-bottom">
      <button class="cam-side" data-go="inspirations"><i>${ic(`<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>`)}</i><span>Idées</span></button>
      <button class="cam-shoot" id="mir-submit" aria-label="Créer ma marque"><i></i><span>Créer</span></button>
      ${latest ? `<button class="cam-side" data-open="${latest.id}" aria-label="Reprendre ${esc(latest.title)}"><i>${coverOf(latest)}</i><span>Reprendre</span></button>` : `<span class="cam-side"></span>`}
    </div>
  </div></main></div>`;
}
