import type { Project as ProjectType, BoardNote } from "../types";
import { PALETTES } from "../lib/palettes";
import { logoCard } from "../lib/cards";
import { photo, photoUrl } from "../lib/photo";
import { esc } from "../state";

/** Cartes de création réelles du projet, jamais fabriquées pour l'occasion : chaque carte
    lit un module déjà généré et validé. S'il manque, la carte ne s'affiche simplement pas. */
function creationTiles(p: ProjectType): string {
  const c = PALETTES[p.palette].c;
  const swatchTile = (label: string) => `<div class="tile txt"><b class="tile-lab">${label}</b>
    <div class="pv-sw" style="margin-top:8px">${c.map(x => `<i style="background:${x}"></i>`).join("")}</div>
    <em style="display:block;margin-top:6px;font-size:11.5px;color:var(--gris)">${esc(PALETTES[p.palette].name)}</em></div>`;

  const m = p.modules, logo = m.visual?.logo || "wordmark";
  return [
      m.strategy ? `<div class="tile big txt"><b class="tile-lab">Positionnement</b><p>${esc(m.strategy.positionnement || m.strategy.cible || "")}</p></div>` : "",
      `<div class="tile" style="background:var(--fond-carte);display:grid;place-items:center">${logoCard(p.title, c, logo, 260, photoUrl(p, "brand"))}</div>`,
      m.packaging ? `<div class="tile">${photo(p, "packaging", `Packaging de ${p.title}`)}<b>Packaging</b></div>` : "",
      m.products?.products?.[0] ? `<div class="tile">${photo(p, "product", `Photo produit : ${m.products.products[0].name}`)}<b>${esc(m.products.products[0].name)}</b></div>` : "",
      m.names?.names?.length ? `<div class="tile txt"><b class="tile-lab">Noms proposés</b>${m.names.names.slice(0, 3).map((n: any) => `<div class="pv-tl"><u>·</u>${esc(n.name)}</div>`).join("")}</div>` : "",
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
  <div class="board-sec"><h2>Ce qui est déjà créé</h2>
    <p class="note">L'univers visuel, les chartes et les documents composés pour ce projet, réunis au même endroit.</p>
    <div class="mood board-mood">${creationTiles(p)}</div></div>

  <div class="board-sec board-notes-head">
    <h2>Tes notes</h2>
    <button class="btn ghost sm" data-act="board-add-note">+ Ajouter une note</button></div>
  <div class="board-notes" id="board-notes">
    ${p.notes.length ? p.notes.map(noteCard).join("") : `<p class="board-notes-empty">Glisse une idée ici : une référence, une couleur à ne pas oublier, une inspiration.</p>`}
  </div>

  <div class="board-cta">
    <button class="btn" data-act="board-create">Créer depuis ce board</button>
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
