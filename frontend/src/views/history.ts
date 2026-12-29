import type { Project as ProjectType } from "../types";
import { esc } from "../state";

/** « Revenir en arrière », ouvert depuis le menu Plus : les 5 dernières versions du projet. Seul
    reste de l'ancien Récapitulatif (29 décembre 2026) : ses cartes répétaient les onglets, et les
    notes déjà écrites restent enregistrées dans p.notes, sans être affichées. */
export function History(p: ProjectType): string {
  return `<h2 class="p-sec">Revenir en arrière</h2>
    <p class="note">${p.history.length ? "Tes derniers changements. Restaure une version si tu préfères ce qu'il y avait avant." : "Aucun changement pour l'instant."}</p>
    <div class="history-list">${p.history.map(v => `
      <div class="history-row"><span>${esc(v.label)}</span>
        <span class="history-date">${new Date(v.createdAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
        <button class="btn ghost sm" data-restore="${v.id}">Restaurer</button></div>`).join("")}</div>`;
}
