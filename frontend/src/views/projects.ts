import { PALETTES } from "../lib/palettes";
import { state, esc, studioOf, progress } from "../state";
import { Side } from "./side";

export function Projects(): string {
  return `<div class="shell">${Side("projects")}<main class="main"><h1 class="hi">Mes projets</h1>
    <p class="sub">Tout est sauvegardé côté serveur. Tu peux fermer et revenir.</p>
    <div class="proj-list" style="margin-top:26px">${!state.projectsLoaded ? `<p class="sub">Chargement…</p>` : state.projects.length ? state.projects.map(p => `
      <button class="proj" data-open="${p.id}"><span class="thumb" style="background:${PALETTES[p.palette].c[0]}">${studioOf(p).emo}</span>
      <span><b>${esc(p.title)}</b><small>${studioOf(p).name} · ${new Date(p.createdAt).toLocaleDateString("fr-FR")}</small>
      <span class="bar"><i style="width:${progress(p)}%"></i></span></span><span class="pct">${progress(p)}%</span></button>`).join("")
      : `<div class="empty"><h3>Aucun projet</h3><p>Commence par Event Studio.</p><button class="btn rose sm" data-go="create" style="margin-top:12px">Créer un projet</button></div>`}</div></main></div>`;
}
