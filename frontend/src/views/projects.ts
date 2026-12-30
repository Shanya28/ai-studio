import { esc, skelRows, state } from "../state";
import { PALETTES, typeLabel } from "../lib/palettes";
import { coverOf } from "./dashboard";
import { Side } from "./side";

/** Recherche affichée seulement à partir de ce nombre de projets : en dessous, tout tient à l'écran. */
const SEARCH_FROM = 7;

/** Mes projets : une grille de photos collées, comme un profil TikTok, le nom écrit dessus. Seulement retrouver ses
    projets : créer se fait depuis l'Accueil, pas d'ici. Partager et
    supprimer se font depuis le projet (bouton Partager, menu Plus), pas depuis la liste. */
export function Projects(): string {
  const count = state.projects.length;
  const sorted = [...state.projects].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime(),
  );

  return `<div class="shell">${Side("projects")}<main class="main">
    <h1 class="tt-h">Mes projets${state.projectsLoaded && count ? `<small>${count} marque${count > 1 ? "s" : ""}</small>` : ""}</h1>

    ${count >= SEARCH_FROM ? `
      <div class="proj-search-wrap">
        <input type="search" id="proj-search-input" placeholder="Rechercher" autocomplete="off" aria-label="Rechercher un projet">
        <button id="proj-search-clear" data-act="clear-proj-search" aria-label="Effacer la recherche" style="display:none">✕</button>
        <div id="proj-search-feedback" style="display:none"></div>
      </div>
    ` : ""}

    ${!state.projectsLoaded ? skelRows(4) : count ? `<div class="tt-grid">
      ${sorted.map(p => {
        const search = `${p.title} ${typeLabel(p.type)} ${p.vibe || ""} ${PALETTES[p.palette]?.name || ""}`.toLowerCase();
        return `<button class="tt-cell editorial-proj-card" data-open="${p.id}" data-search-content="${esc(search)}">${coverOf(p)}<span>${esc(p.title)}</span></button>`;
      }).join("")}
      <p id="proj-search-empty" style="display:none;grid-column:1/-1;text-align:center;color:var(--gris)">Aucun projet ne correspond.</p>
    </div>` : `
      <div class="proj-empty">
        <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4.5a2 2 0 0 1 1.4.6L12.5 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/></svg>
        <p>Aucun projet pour l'instant</p>
        <button class="btn" data-go="dashboard">Créer ma première marque</button>
      </div>
    `}
  </main></div>`;
}
