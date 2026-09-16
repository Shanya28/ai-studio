import type { Project } from "../types";
import { PALETTES, STUDIOS } from "../lib/palettes";
import { scene, logoSVG, nailSVG, invSVG } from "../lib/svg";
import { invitationView } from "../lib/invitation";
import { state, esc, studioOf, subtitleOf, progress } from "../state";
import { Side } from "./side";

export interface AssetTile { n: string; s: string; v: string; id: string; tab: string; }

export function assetsOf(p: Project): AssetTile[] {
  const c = PALETTES[p.palette].c;
  if (p.studio === "brand") {
    const logo = p.modules.visual?.logo || "wordmark";
    return [
      { n: "Logo", s: p.title, v: logoSVG(p.title, c, logo), id: p.id, tab: "visuel" },
      { n: "Monogramme", s: p.title, v: logoSVG(p.title, c, "monogramme"), id: p.id, tab: "visuel" },
      { n: "Packaging", s: p.title, v: scene("drape", c), id: p.id, tab: "produits" },
    ];
  }
  if (p.studio === "beauty") {
    const nails = p.modules.looks?.nails || [];
    return [
      { n: "Ongles", s: nails[0]?.name || "", v: nails[0] ? nailSVG(nails[0].style, c) : "", id: p.id, tab: "looks" },
      { n: "Teintes", s: PALETTES[p.palette].name, v: scene("jewels", c), id: p.id, tab: "profil" },
      { n: nails[2]?.name || "Ongles", s: "Nail art", v: nails[2] ? nailSVG(nails[2].style, c) : "", id: p.id, tab: "looks" },
    ];
  }
  return [
    { n: "Invitation", s: p.title, v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(150deg,${c[0]},${c[2]})">${invSVG({ invitation: invitationView(p) }, 78)}</div>`, id: p.id, tab: "invitees" },
    { n: "Moodboard", s: p.modules.theme?.name || p.title, v: scene("table", c), id: p.id, tab: "vision" },
    { n: "Fleurs", s: p.modules.theme?.name || p.title, v: scene("flowers", c), id: p.id, tab: "vision" },
  ];
}

/* ---------- DASHBOARD ---------- */
export function Dashboard(): string {
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const list = !state.projectsLoaded ? `<p class="sub">Chargement de tes projets…</p>` :
    state.projects.length ? state.projects.map(p => `
    <button class="proj" data-open="${p.id}"><span class="thumb" style="background:${PALETTES[p.palette].c[0]}">${studioOf(p).emo}</span>
      <span><b>${esc(p.title)}</b><small>${esc(subtitleOf(p))}</small>
      <span class="bar"><i style="width:${progress(p)}%"></i></span></span><span class="pct">${progress(p)}%</span></button>`).join("")
      : `<div class="empty"><h3>Rien ici pour l'instant</h3><p>Ton premier projet prend environ une minute à créer.</p>
      <button class="btn rose sm" data-go="create" style="margin-top:12px">Créer un projet</button></div>`;
  const assets = state.projectsLoaded ? state.projects.flatMap(assetsOf).slice(0, 8) : [];
  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="topline"><div><h1 class="hi">${hello} ${esc(state.user?.name || state.draft.host)} ✨</h1><p class="sub">Qu'est-ce que tu crées aujourd'hui ?</p></div>
      <button class="btn ghost sm" data-go="create">Choisir un studio moi-même</button></div>
    <div class="mir-card">
      <textarea id="mir-input" rows="2" placeholder="Une baby shower rose et blanche pour 25 personnes…"></textarea>
      <div class="mir-row">
        <button class="btn" id="mir-submit">✨ Rendre ça réel</button>
        <p class="mir-hint">Décris ton idée, le studio se choisit tout seul : thème et invitation (Event), nom et packaging (Brand), ou routine et looks (Beauty).</p>
      </div>
    </div>
    <div class="studios-grid">${STUDIOS.map(x => `
      <button class="studio-card" data-studio="${x.id}"><span class="pill">Disponible</span>
        <h3>${x.name}</h3><p>${x.desc}</p><span class="tail">Commencer</span></button>`).join("")}</div>
    <div class="sec-h"><h2>Mes projets</h2>${state.projects.length ? '<button data-go="projects">Tout voir</button>' : ""}</div>
    <div class="proj-list">${list}</div>
    ${assets.length ? `<div class="sec-h"><h2>Créations récentes</h2></div><div class="assets">${assets.map(a => `
      <button class="asset" data-open="${a.id}" data-tab="${a.tab}"><div class="vis">${a.v}</div><div class="lab">${a.n}<small>${esc(a.s)}</small></div></button>`).join("")}</div>` : ""}
  </main></div>`;
}
