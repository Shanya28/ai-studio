import type { Project as ProjectType, BoardNote } from "../types";
import { PALETTES, BEAUTY_INK } from "../lib/palettes";
import { scene, photoOr, invSVG, logoSVG, nailSVG } from "../lib/svg";
import { invitationView } from "../lib/invitation";
import { esc } from "../state";

/** Cartes de création réelles du projet, jamais fabriquées pour l'occasion : chaque carte
    lit un module déjà généré et validé. S'il manque, la carte ne s'affiche simplement pas. */
function creationTiles(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  const swatchTile = (label: string) => `<div class="tile txt"><b class="tile-lab">${label}</b>
    <div class="pv-sw" style="margin-top:8px">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
    <em style="display:block;margin-top:6px;font-size:11.5px;color:var(--gris)">${esc(PALETTES[p.palette].name)}</em></div>`;

  if (p.studio === "brand") {
    const m = p.modules, logo = m.visual?.logo || "wordmark";
    return [
      m.strategy ? `<div class="tile big txt"><b class="tile-lab">Positionnement</b><p>${esc(m.strategy.positioning || m.strategy.pitch || "")}</p></div>` : "",
      `<div class="tile" style="background:#fff;display:grid;place-items:center">${logoSVG(p.title, c, logo, 260)}</div>`,
      photoOr(m.packagingImage?.url, "drape", c, "") ? `<div class="tile">${photoOr(m.packagingImage?.url, "drape", c, `Packaging généré pour ${p.title}`)}<b>Packaging</b></div>` : "",
      m.names?.names?.length ? `<div class="tile txt"><b class="tile-lab">Noms proposés</b>${m.names.names.slice(0, 3).map((n: any) => `<div class="pv-tl"><u>·</u>${esc(n.name)}</div>`).join("")}</div>` : "",
      swatchTile("Palette"),
    ].filter(Boolean).join("");
  }
  if (p.studio === "beauty") {
    const m = p.modules, nails = m.looks?.nails || [], c = BEAUTY_INK;
    return [
      m.looks?.description ? `<div class="tile big txt"><b class="tile-lab">Look</b><p>${esc(m.looks.description)}</p></div>` : "",
      nails[0] ? `<div class="tile" style="background:${c[0]}">${nailSVG(nails[0].style, c)}<b>${esc(nails[0].name || "Ongles")}</b></div>` : "",
      nails[1] ? `<div class="tile" style="background:${c[0]}">${nailSVG(nails[1].style, c)}<b>${esc(nails[1].name || "Ongles")}</b></div>` : "",
      m.routine ? `<div class="tile txt"><b class="tile-lab">Routine matin</b>${(m.routine.matin || []).slice(0, 3).map((s: any) => `<div class="pv-tl"><u>·</u>${esc(typeof s === "string" ? s : s.step)}</div>`).join("")}</div>` : "",
    ].filter(Boolean).join("");
  }
  const m = p.modules, mood = m.mood?.tiles || [];
  return [
    mood[0] ? `<div class="tile big">${photoOr(m.moodboardImage?.url, mood[0].kind, c, `Moodboard généré pour ${p.title}, ambiance ${mood[0].label || ""}`)}<b>${esc(mood[0].label || "Moodboard")}</b></div>` : "",
    mood[1] ? `<div class="tile">${scene(mood[1].kind, c)}<b>${esc(mood[1].label || "")}</b></div>` : "",
    `<div class="tile inv-tile">${invSVG({ invitation: invitationView(p) }, 150)}</div>`,
    m.theme ? `<div class="tile txt"><b class="tile-lab">${esc(m.theme.name)}</b><p>${esc(m.theme.concept || "")}</p></div>` : "",
    swatchTile("Palette"),
  ].filter(Boolean).join("");
}

function noteCard(n: BoardNote): string {
  return `<div class="board-note" data-note="${n.id}" style="left:${n.x}%;top:${n.y}%;background:${esc(n.color)}">
    <div class="board-note-top"><i class="board-note-drag" data-note-drag="${n.id}">⠿⠿</i>
      <button class="board-note-del" data-note-del="${n.id}" aria-label="Supprimer la note">×</button></div>
    <textarea data-note-text="${n.id}" placeholder="Écris une idée, une référence…" maxlength="280">${esc(n.text)}</textarea>
  </div>`;
}

export function Board(p: ProjectType): string {
  return `
  <div class="board-sec"><h2>Ce que ton studio a déjà créé</h2>
    <p class="note">Le moodboard, les visuels et les textes générés pour ce projet, réunis au même endroit.</p>
    <div class="mood board-mood">${creationTiles(p)}</div></div>

  <div class="board-sec board-notes-head">
    <h2>Tes notes</h2>
    <button class="btn ghost sm" data-act="board-add-note">+ Ajouter une note</button></div>
  <div class="board-notes" id="board-notes">
    ${p.notes.length ? p.notes.map(noteCard).join("") : `<p class="board-notes-empty">Glisse une idée ici : une référence, une couleur à ne pas oublier, une inspiration.</p>`}
  </div>

  <div class="board-cta">
    <button class="btn" data-act="board-create">✨ Créer depuis ce board</button>
    <p class="note">L'assistant regarde ce qui existe déjà sur ce projet et propose de nouvelles créations cohérentes avec le reste.</p>
  </div>

  ${p.history.length ? `<div class="board-sec"><h2>Historique</h2>
    <p class="note">Les 5 derniers changements. Restaure une version si tu préfères ce qu'il y avait avant.</p>
    <div class="history-list">${p.history.map(v => `
      <div class="history-row"><span>${esc(v.label)}</span>
        <span class="history-date">${new Date(v.createdAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
        <button class="btn ghost sm" data-restore="${v.id}">Restaurer</button></div>`).join("")}</div>
  </div>` : ""}`;
}
