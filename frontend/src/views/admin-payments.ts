import { state, esc, relativeTime } from "../state";
import { fcfa } from "../lib/palettes";
import { Side } from "./side";

/* ---------- CONFIRMATION MANUELLE DES PAIEMENTS MOMO (#/admin-paiements) ----------
   Réservée à ADMIN_EMAILS côté serveur (voir backend/src/http/admin.routes.ts) : n'importe
   quelle utilisatrice connectée peut ouvrir cette route, mais seule l'opératrice y voit
   vraiment quelque chose (403 sinon, traité comme une liste vide, voir loadAdminPending()). */
export function AdminPayments(): string {
  const rows = state.adminPending;
  return `<div class="shell">${Side("profile")}<main class="main">
    <div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" data-go="profile">← Retour à mon profil</button><button class="btn ghost sm" data-go="admin-retours">Retours de test</button></div>
    <h1 class="hi">Paiements MoMo à confirmer</h1>
    <p class="sub">Vérifie la réception dans ton appli MTN MoMo avant de confirmer : c'est manuel, rien n'est automatique.</p>
    ${state.adminPendingLoading ? `<p class="note" style="margin-top:20px">Chargement…</p>`
      : rows.length === 0 ? `<p class="note" style="margin-top:20px">Rien en attente pour le moment.</p>`
      : `<div class="card" style="margin-top:20px;max-width:640px">
        ${rows.map((p) => `
        <div class="kv" style="align-items:flex-start;flex-direction:column;gap:8px;padding:14px 0">
          <div style="display:flex;justify-content:space-between;width:100%">
            <b>${fcfa(p.amountFcfa)} · ${esc(p.userEmail)}</b><span style="color:var(--gris);font-size:12.5px">${relativeTime(p.createdAt)}</span>
          </div>
          <div style="color:var(--gris);font-size:13px">${p.kind === "subscription" ? "Abonnement Créatrice" : `Projet ${esc(p.projectId || "")}`}${p.providerRef ? ` · réf. : ${esc(p.providerRef)}` : ""}</div>
          <div style="display:flex;gap:8px">
            <button class="btn sm" data-admin-confirm="${p.id}" data-outcome="successful">Confirmer</button>
            <button class="btn ghost sm" data-admin-confirm="${p.id}" data-outcome="failed">Rejeter</button>
          </div>
        </div>`).join("")}
      </div>`}
  </main></div>`;
}
