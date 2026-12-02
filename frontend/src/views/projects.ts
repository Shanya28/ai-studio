import { esc, studioOf, skelRows, relativeTime, state } from "../state";
import { PALETTES } from "../lib/palettes";
import { coverOf } from "./dashboard";
import { Side } from "./side";

/** Recherche affichée seulement à partir de ce nombre de projets : en dessous, tout tient à l'écran. */
const SEARCH_FROM = 7;

/** Mes projets : une carte par projet (photo, titre, studio, date), comme l'accueil. Partager et
    supprimer se font depuis le projet (bouton Partager, menu Plus), pas depuis la liste. */
export function Projects(): string {
  const count = state.projects.length;
  const sorted = [...state.projects].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime(),
  );

  return `<div class="shell">${Side("projects")}<main class="main">
    <div class="proj-head">
      <h1 class="hi">Mes projets</h1>
      <button class="btn sm" data-go="create">Nouveau projet</button>
    </div>

    ${count >= SEARCH_FROM ? `
      <div class="proj-search-wrap">
        <input type="search" id="proj-search-input" placeholder="Rechercher" autocomplete="off" aria-label="Rechercher un projet">
        <button id="proj-search-clear" data-act="clear-proj-search" aria-label="Effacer la recherche" style="display:none">✕</button>
        <div id="proj-search-feedback" style="display:none"></div>
      </div>
    ` : ""}

    ${!state.projectsLoaded ? skelRows(4) : count ? `<div class="dash-list editorial-proj-grid">
      ${sorted.map(p => {
        const search = `${p.title} ${studioOf(p).name} ${p.vibe || ""} ${PALETTES[p.palette]?.name || ""}`.toLowerCase();
        return `<button class="dash-proj editorial-proj-card" data-open="${p.id}" data-search-content="${esc(search)}">
          <span class="dash-cover">${coverOf(p)}</span>
          <span class="dash-txt"><b>${esc(p.title)}</b><small>${esc(studioOf(p).name)} · ${relativeTime(p.updatedAt || p.createdAt)}</small></span>
        </button>`;
      }).join("")}
      <p id="proj-search-empty" style="display:none;grid-column:1/-1;text-align:center;color:var(--gris)">Aucun projet ne correspond.</p>
    </div>` : `
      <div class="proj-empty">
        <p>Tu n'as pas encore de projet.</p>
        <button class="btn" data-go="create">Créer mon premier projet</button>
      </div>
    `}
  </main></div>`;
}
