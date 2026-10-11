import { PALETTES } from "../lib/palettes";
import { studioIcon } from "../lib/cards";
import { state, esc, studioOf, progress, skelRows } from "../state";
import { Side } from "./side";

export function Projects(): string {
  return `<div class="shell">${Side("projects")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour à l'accueil
    </button>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px">
      <div>
        <h1 class="hi">Mes projets</h1>
        <p class="sub">Tous tes univers créatifs sauvegardés sur l'Atelier. Tu peux les modifier ou les exporter à tout moment.</p>
      </div>
      <button class="btn rose sm" data-go="create">Nouveau projet +</button>
    </div>

    <div class="proj-list" style="margin-top:24px">
      ${!state.projectsLoaded ? skelRows(4) : state.projects.length ? state.projects.map(p => `
        <div class="proj-item-row" style="display:flex;align-items:center;gap:8px;position:relative;width:100%">
          <button class="proj" data-open="${p.id}" style="flex:1;margin:0">
            <span class="thumb" style="background:${PALETTES[p.palette].c[0]}">${studioIcon(studioOf(p).id)}</span>
            <span><b>${esc(p.title)}</b><small>${studioOf(p).name} · ${new Date(p.createdAt).toLocaleDateString("fr-FR")}</small>
            <span class="bar"><i style="width:${progress(p)}%"></i></span></span>
            <span class="pct">${progress(p)}%</span>
          </button>
          <button class="btn-del-proj" data-act="delete-project" data-proj-id="${p.id}" data-proj-title="${esc(p.title)}" title="Supprimer ce projet" aria-label="Supprimer ce projet" style="background:var(--fond-carte);border:1px solid var(--trait);color:var(--gris);padding:14px 15px;cursor:pointer;border-radius:14px;display:flex;align-items:center;justify-content:center;transition:all .15s">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </button>
        </div>`).join("")
        : `<div class="empty"><h3>Aucun projet pour le moment</h3><p>Crée ton premier projet dans Event, Brand, Beauty, Money ou Carrière.</p><button class="btn rose sm" data-go="create" style="margin-top:12px">Créer un projet</button></div>`}
    </div>
  </main></div>`;
}
