import type { Project, StudioId } from "../types";
import { PALETTES, STUDIOS, BEAUTY_FOCUS_OPTIONS } from "../lib/palettes";
import { scene, logoSVG, nailSVG, invSVG } from "../lib/svg";
import { invitationView } from "../lib/invitation";
import { state, esc, studioOf, progress, skelRows, relativeTime, loadBillingState } from "../state";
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
    // Les tuiles ongles/teintes n'ont de sens que si "ongles" fait partie du focus
    // (seul focus qui génère modules.looks, voir backend/src/ai/orchestrator.ts) : sinon
    // ces vignettes vernis s'affichaient sur un projet "dents" ou "corps" uniquement,
    // même défaut déjà corrigé dans project.ts::Cover().
    if (p.beautyFocus.includes("ongles")) {
      const nails = p.modules.looks?.nails || [];
      return [
        { n: "Ongles", s: nails[0]?.name || "", v: nails[0] ? nailSVG(nails[0].style, c) : "", id: p.id, tab: "looks" },
        { n: "Teintes", s: PALETTES[p.palette].name, v: scene("jewels", c), id: p.id, tab: "profil" },
        { n: nails[2]?.name || "Ongles", s: "Nail art", v: nails[2] ? nailSVG(nails[2].style, c) : "", id: p.id, tab: "looks" },
      ];
    }
    const focusLabel = p.beautyFocus.map((f) => BEAUTY_FOCUS_OPTIONS.find((o) => o.id === f)?.label ?? f).join(" · ");
    const getready = p.modules.getready;
    return [
      { n: focusLabel || "Profil", s: p.modules.profile?.style || "", v: scene("jewels", c), id: p.id, tab: "profil" },
      { n: "Palette", s: PALETTES[p.palette].name, v: scene("jewels", c), id: p.id, tab: "profil" },
      { n: getready?.groups.length ? `${getready.groups.length} étapes` : "Plan", s: "Avant le jour J", v: scene("lights", c), id: p.id, tab: "profil" },
    ];
  }
  return [
    { n: "Invitation", s: p.title, v: `<div style="display:grid;place-items:center;height:100%;background:linear-gradient(150deg,${c[0]},${c[2]})">${invSVG({ invitation: invitationView(p) }, 78)}</div>`, id: p.id, tab: "invitees" },
    { n: "Moodboard", s: p.modules.theme?.name || p.title, v: scene("table", c), id: p.id, tab: "vision" },
    { n: "Fleurs", s: p.modules.theme?.name || p.title, v: scene("flowers", c), id: p.id, tab: "vision" },
  ];
}

/** Aperçu générique du studio (pas un vrai projet, juste de quoi montrer ce qui en sort) :
    même esprit que le mockup du hero sur la landing, une palette de démonstration par studio. */
function studioPreview(id: StudioId): string {
  const c = PALETTES[id === "beauty" ? "lavande" : id === "brand" ? "sauge" : "rose-or"].c;
  const visual = id === "brand"
    ? `<div style="display:grid;place-items:center;height:100%;background:#fff">${logoSVG("Lunora", c, "wordmark", 200)}</div>`
    : id === "beauty" ? nailSVG("fleur", c, 200) : scene("table", c);
  return `<div class="studio-preview">${visual}
    <div class="studio-sw">${c.slice(0, 4).map(x => `<i style="background:${x}"></i>`).join("")}</div></div>`;
}

/* ---------- DASHBOARD ---------- */
export function Dashboard(): string {
  const h = new Date().getHours(), hello = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const list = !state.projectsLoaded ? skelRows(3) :
    state.projects.length ? state.projects.slice(0, 5).map(p => {
      const n = Object.values(p.modules).filter(v => v != null).length;
      return `<button class="proj" data-open="${p.id}"><span class="thumb" style="background:${PALETTES[p.palette].c[0]}">${studioOf(p).emo}</span>
      <span><b>${esc(p.title)}</b><small>${n} créations · Modifié ${relativeTime(p.updatedAt)}</small>
      <span class="bar"><i style="width:${progress(p)}%"></i></span></span><span class="pct">${progress(p)}%</span></button>`;
    }).join("")
      : `<div class="empty"><h3>Rien ici pour l'instant</h3><p>Ton premier projet prend environ une minute à créer.</p>
      <button class="btn rose sm" data-go="create" style="margin-top:12px">Créer un projet</button></div>`;
  const assets = state.projectsLoaded ? state.projects.flatMap(assetsOf).slice(0, 8) : [];
  if (!state.billing && !state.billingLoading) loadBillingState();
  return `<div class="shell">${Side("dashboard")}<main class="main">
    <div class="topline"><h1 class="hi">${hello} ${esc(state.user?.name || state.draft.host)} 👋</h1>
      <div style="display:flex;gap:10px;align-items:center">
        <button class="credit-pill" data-go="subscription">✨ ${state.billing ? state.billing.creditBalance : "…"} crédits</button>
        <button class="btn ghost sm" data-go="create">Choisir un studio moi-même</button>
      </div></div>

    <div class="mir-card mir-hero">
      <h2 class="mir-heading">Qu'est-ce qu'on crée aujourd'hui ?</h2>
      <p class="mir-sub">Décris ton idée, même si elle n'est pas encore claire.</p>
      <textarea id="mir-input" rows="2" placeholder="Une soirée d'anniversaire rose et argent…"></textarea>
      <div class="mir-row"><button class="btn" id="mir-submit">✨ Rendre ça réel →</button></div>
      <div class="mir-suggest">
        <button class="chip" data-mir-fill="Organiser mon anniversaire, je n'ai pas encore d'idée de thème précise">🎂 Anniversaire</button>
        <button class="chip" data-mir-fill="Lancer une petite marque, je n'ai pas encore de nom">💍 Lancer une marque</button>
        <button class="chip" data-mir-fill="Un nouveau look pour une occasion à venir">💄 Nouveau look</button>
      </div>
    </div>

    <div class="sec-h"><h2>Explore AI Studio</h2></div>
    <div class="studios-grid">${STUDIOS.map(x => `
      <button class="studio-card" data-studio="${x.id}">${studioPreview(x.id)}<span class="pill">Disponible</span>
        <h3>${x.name}</h3><p>${x.desc}</p><span class="tail">Commencer</span></button>`).join("")}</div>

    <div class="sec-h"><h2>Mes projets</h2>${state.projects.length ? '<button data-go="projects">Voir tous mes projets →</button>' : ""}</div>
    <div class="proj-list">${list}</div>
    ${assets.length ? `<div class="sec-h"><h2>Créations récentes</h2></div><div class="assets">${assets.map(a => `
      <button class="asset" data-open="${a.id}" data-tab="${a.tab}"><div class="vis">${a.v}</div><div class="lab">${a.n}<small>${esc(a.s)}</small></div></button>`).join("")}</div>` : ""}
  </main></div>`;
}
