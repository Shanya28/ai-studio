import { state } from "../state";
import { STUDIOS } from "../lib/palettes";
import { MISSIONS } from "../lib/missions";
import { AdminShell } from "./admin-shell";

/* ---------- APERÇU (#/admin) : où en est le service, en un coup d'oeil ---------- */
export function AdminOverview(): string {
  const o = state.adminOverview;
  const tile = (label: string, value: string, sub: string, go?: string) =>
    `<div class="card adm-tile" ${go ? `data-go="${go}" style="cursor:pointer"` : ""}><small>${label}</small><b>${value}</b><span>${sub}</span></div>`;
  if (!o) return AdminShell("admin", `<h1 class="hi">Aperçu</h1><p class="note" style="margin-top:20px">Chargement…</p>`);
  const started = new Set(state.adminTesters.filter((t) => t.mission).map((t) => t.mission)).size;
  const usd = (n: number) => `${n.toFixed(2).replace(".", ",")} $`;
  return AdminShell("admin", `<h1 class="hi">Aperçu</h1>
    <div class="adm-tiles">
      ${tile("Retours à lire", String(o.feedbackNew), `sur ${o.feedbackTotal} reçus`, "admin-retours")}
      ${tile("Missions commencées", `${started} / ${MISSIONS.length}`, "codes utilisés", "admin-missions")}
      ${tile("Paiements à confirmer", String(o.paymentsPending), "MoMo manuel", "admin-paiements")}
      ${tile("Comptes", String(o.users), `${o.verifiedUsers} confirmés`, "admin-comptes")}
      ${tile("Projets", String(o.projects), STUDIOS.filter((s) => o.byStudio[s.id]).map((s) => `${s.name.replace(" Studio", "")} ${o.byStudio[s.id]}`).join(" · ") || "aucun pour l'instant")}
      ${tile("Dépense Gemini", usd(o.spendTodayUsd), `aujourd'hui${o.dailyBudgetUsd > 0 ? ` sur ${usd(o.dailyBudgetUsd)}` : ""} · ${usd(o.spendMonthUsd)} ce mois${o.monthlyBudgetUsd > 0 ? ` sur ${usd(o.monthlyBudgetUsd)}` : ""}`, "admin-service")}
    </div>
    <h2 class="adm-sec">Est-ce que ça prend ?</h2>
    <p class="note" style="margin:0 0 12px">Calculé sur ce que Wura enregistre déjà, rien de plus. « Revenues » compte la création d'un projet et ce qui appelle l'IA (Ajuster, Régénérer) : cocher une case ou changer un prix n'est pas daté, le chiffre réel est donc un peu plus haut.</p>
    <div class="adm-tiles">
      ${tile("Revenues", String(o.returnedUsers ?? 0), "actives deux jours différents ou plus")}
      ${tile("Projets partagés", String(o.sharedProjects ?? 0), "au moins une réponse d'invitée arrivée par le lien")}
      ${tile("Venues par parrainage", String(o.referredUsers ?? 0), "comptes confirmés")}
    </div>`);
}
