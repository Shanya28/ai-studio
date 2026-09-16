import type { Project as ProjectType } from "../types";
import { PALETTES, fcfa, BRAND_TYPES } from "../lib/palettes";
import { scene, photoOr, invSVG, logoSVG, nailSVG } from "../lib/svg";
import { invitationView } from "../lib/invitation";
import { state, esc, cur, studioOf, zonesOf, progress } from "../state";
import { Side } from "./side";
import { Panel } from "../panels/event";
import { PanelBrand } from "../panels/brand";
import { PanelBeauty } from "../panels/beauty";
import { Dashboard } from "./dashboard";
import { Board } from "./board";

function panelOf(p: ProjectType): string {
  if (state.tab === "board") return Board(p);
  return p.studio === "brand" ? PanelBrand(p) : p.studio === "beauty" ? PanelBeauty(p) : Panel(p);
}

export function Cover(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  if (p.studio === "brand") {
    const logo = p.modules.visual?.logo || "wordmark";
    return `<div class="cover">
    <button class="cv wide" data-tab="visuel" style="background:#fff">${logoSVG(p.title, c, logo, 420)}</button>
    <button class="cv" data-tab="visuel">${scene("drape", c)}<b>Palette</b></button>
    <button class="cv" data-tab="produits">${photoOr(p.modules.packagingImage?.url, "jewels", c)}<b>${p.modules.packagingImage?.url ? "Packaging" : "Collection"}</b></button></div>`;
  }
  if (p.studio === "beauty") {
    const nails = p.modules.looks?.nails || [];
    return `<div class="cover">
    <button class="cv wide" data-tab="looks">${nails[0] ? nailSVG(nails[0].style, c, 420) : ""}<b>${esc(nails[0]?.name || "")}</b></button>
    <button class="cv" data-tab="profil">${scene("jewels", c)}<b>Teintes</b></button>
    <button class="cv" data-tab="looks">${nails[1] ? nailSVG(nails[1].style, c, 220) : ""}<b>${esc(nails[1]?.name || "")}</b></button></div>`;
  }
  const mood = p.modules.mood?.tiles || [], theme = p.modules.theme;
  return `<div class="cover">
    <button class="cv wide" data-tab="vision">${mood[0] ? photoOr(p.modules.moodboardImage?.url, mood[0].kind, c) : ""}<b>${esc(theme?.name || p.title)}</b></button>
    <button class="cv" data-tab="vision">${mood[2] ? scene(mood[2].kind, c) : ""}<b>${esc(mood[2]?.label || "")}</b></button>
    <button class="cv inv" data-tab="invitees" style="background:linear-gradient(150deg,${c[0]},${c[2]})">${invSVG({ invitation: invitationView(p) }, 92)}<b>Invitation</b></button></div>`;
}

export function Project(): string {
  const p = cur(); if (!p) return Dashboard();
  const S = studioOf(p), Z = zonesOf(p);
  if (!Z.some(z => z[0] === state.tab)) state.tab = Z[0]![0]!;
  const meta = p.studio === "event"
    ? [p.modules.theme?.name || p.title, `${p.guestList.filter(g => g.status === "Vient").length}/${p.guests ?? "?"} confirmées`, fcfa(p.budget), p.date ? new Date(p.date).toLocaleDateString("fr-FR") : "date à confirmer"]
    : p.studio === "brand"
      ? [(BRAND_TYPES.find(t => t.id === p.type) || { label: "" }).label, `${p.modules.products?.products?.length || 0} pièces`, PALETTES[p.palette].name]
      : [p.modules.profile?.style || p.vibe, `Peau ${(p.modules.profile?.peau || "").toLowerCase()}`, fcfa(p.budget)];
  const sugg = p.studio === "brand" ? ["Rends la marque plus premium", "Passe la palette en lavande", "Renomme la marque"]
    : p.studio === "beauty" ? ["Routine plus courte", "Look plus naturel", "Budget 15 000 FCFA"]
      : ["Je n'ai que 100 000 FCFA", "Ajoute 5 invitées", "Passe la palette en sauge"];
  return `<div class="shell">${Side("projects")}<main class="main">
    <div class="p-head"><div><div class="crumb">${S.name} · Mes projets</div>
      <h1 class="p-title">${esc(p.title)}</h1>
      <div class="p-meta">${meta.map(m => `<span>${esc(m)}</span>`).join("")}</div></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="pct">${progress(p)}%</span>
        ${p.studio === "event" ? `<button class="btn sm" data-act="copy-link">Partager le lien</button>` : `<button class="btn ghost sm" data-act="export">Exporter</button>`}
        <button class="btn ghost sm ${state.askOpen ? "on" : ""}" data-act="toggle-ask" title="Demander un changement en une phrase">✦</button></div></div>
    ${Cover(p)}
    ${state.askOpen ? `<div class="ask"><span>✦</span>
      <input id="ai-in" placeholder="Une phrase : ce que tu veux changer dans ce projet">
      <button class="btn sm" data-act="ai-send">Appliquer</button></div>
      <div class="chips" style="margin:-8px 0 18px">${sugg.map(c => `<button class="chip" data-ai="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}
    ${state.creditGate ? `<div class="credit-gate">
      <p>${esc(state.creditGate.message)}</p>
      <div class="credit-gate-actions">
        <button class="btn" data-go="pricing">Passer à Creator</button>
        <button class="btn ghost" data-act="buy-credits">Acheter des crédits</button>
      </div></div>` : ""}
    <div class="tabs">${Z.map(([k, l]) => `<button class="${state.tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("")}</div>
    ${panelOf(p)}</main></div>`;
}
