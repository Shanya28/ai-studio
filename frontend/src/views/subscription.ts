import { state } from "../state";
import { priceFcfa } from "../lib/palettes";
import { Side } from "./side";
import type { PaymentSummary } from "../types";

const PLAN_LABEL: Record<string, string> = { free: "Gratuit", creator: "Créatrice" };
const STATUS_LABEL: Record<string, string> = { active: "Actif", expired: "Expiré", cancelled: "Annulé" };
const PAY_STATUS_LABEL: Record<string, string> = {
  pending: "En attente", processing: "En cours", successful: "Réussi",
  failed: "Échoué", cancelled: "Annulé", refunded: "Remboursé",
};
const METHOD_LABEL: Record<string, string> = { mtn_momo: "MTN MoMo", moov_money: "Moov Money", card: "Carte" };

function paymentRow(p: PaymentSummary): string {
  const tagClass = p.status === "successful" ? "yes" : p.status === "failed" || p.status === "cancelled" ? "no" : "";
  const date = new Date(p.createdAt).toLocaleDateString("fr-FR");
  const project = p.projectId ? state.projects.find(x => x.id === p.projectId) : null;
  const label = p.kind === "subscription" ? `Créatrice, ${p.period === "monthly" ? "mensuel" : "annuel"}` : `Projet « ${project?.title || p.projectId || ""} »`;
  return `<div class="payment-row">
    <span>${date} · ${label}${p.method ? ` · ${METHOD_LABEL[p.method] || p.method}` : ""}</span>
    <b class="money">${priceFcfa(p.amountFcfa)}</b>
    <span class="tag ${tagClass}">${PAY_STATUS_LABEL[p.status] || p.status}</span></div>`;
}

export function Subscription(): string {
  const b = state.billing, payments = state.payments;
  return `<div class="shell">${Side("subscription")}<main class="main">
    <button class="btn ghost sm back-nav-btn" data-act="go-back" data-back-to="dashboard" style="margin-bottom:14px;display:inline-flex;align-items:center;gap:6px;font-size:13px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
      Retour à l'accueil
    </button>
    <h1 class="hi">Mon offre et mes paiements</h1>
    <div class="card" style="margin-top:22px;max-width:520px">
      ${b ? `
      <div class="kv"><span>Offre</span><b>${PLAN_LABEL[b.plan] || b.plan}</b></div>
      <div class="kv"><span>Statut</span><span class="tag ${b.status === "active" ? "yes" : "no"}">${STATUS_LABEL[b.status] || b.status}</span></div>
      ${b.expiresAt ? `<div class="kv"><span>Prochaine échéance</span><b>${new Date(b.expiresAt).toLocaleDateString("fr-FR")}</b></div>` : ""}
      ` : `<p class="note">${state.billingLoading ? "Chargement…" : "Impossible de charger l'abonnement."}</p>`}
      <div class="hero-actions" style="margin-top:16px">
        <button class="btn" data-go="pricing">${b?.plan === "creator" ? "Voir les offres" : "Passer à Créatrice"}</button>
      </div>
    </div>

    <div class="sec-h"><h2>Historique des paiements</h2></div>
    ${payments.length ? `<div class="payments-list">${payments.map(paymentRow).join("")}</div>`
      : `<p class="empty">${state.paymentsLoaded ? "Aucun paiement pour l'instant." : "Chargement…"}</p>`}
  </main></div>`;
}
