import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import { Side } from "./side";

const ALL_METHODS: { id: "mtn_momo" | "moov_money" | "card"; label: string; hint: string }[] = [
  { id: "mtn_momo", label: "MTN MoMo", hint: "Mobile Money" },
  { id: "moov_money", label: "Moov Money", hint: "Mobile Money" },
  { id: "card", label: "Carte bancaire", hint: "Visa, Mastercard" },
];
// Tant qu'aucun agrégateur n'est branché, seul MTN MoMo a une confirmation possible (voir
// billing/momo-manual-provider.ts côté serveur, qui refuserait les deux autres de toute façon) :
// inutile de proposer des moyens de paiement qui resteraient bloqués en attente pour toujours.
const methodsFor = () => state.pricingConfig?.paymentProvider === "momo_manual" ? ALL_METHODS.filter(m => m.id === "mtn_momo") : ALL_METHODS;

function summary(): { title: string; sub: string; price: string } {
  const c = state.checkout, cfg = state.pricingConfig;
  if (c.amountFcfa != null) {
    return {
      title: c.kind === "subscription" ? "Offre Creator" : "Pack de crédits",
      sub: c.kind === "subscription" ? (c.period === "monthly" ? "Facturation mensuelle" : "Facturation annuelle") : "",
      price: priceFcfa(c.amountFcfa),
    };
  }
  if (c.kind === "subscription" && cfg) {
    const plan = cfg.plans.find(p => p.code === "creator")!;
    const price = c.period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;
    return { title: "Offre Creator", sub: c.period === "monthly" ? "Facturation mensuelle" : "Facturation annuelle", price: priceFcfa(price) };
  }
  if (c.kind === "credit_pack" && cfg) {
    const pack = cfg.creditPacks.find(p => p.id === c.packId);
    return { title: pack?.label || "Pack de crédits", sub: "", price: pack ? priceFcfa(pack.priceFcfa) : "" };
  }
  return { title: "Sélection", sub: "", price: "" };
}

function paymentPanel(): string {
  const c = state.checkout;
  if (!c.paymentId) {
    return `<div class="card" style="margin-top:16px;max-width:460px">
      <h3 style="font-size:16px">Moyen de paiement</h3>
      <div class="pm-grid">${methodsFor().map(m => `
        <button class="pm-chip ${c.method === m.id ? "on" : ""}" data-pm="${m.id}">
          <b>${m.label}</b><small>${m.hint}</small></button>`).join("")}</div>
      <button class="btn" style="margin-top:16px" data-act="start-checkout" ${c.busy ? "disabled" : ""}>
        ${c.busy ? "…" : "Payer"}</button>
    </div>`;
  }
  if (c.status === "processing") {
    return `<div class="card" style="margin-top:16px;max-width:460px">
      <span class="dev-badge" style="background:var(--blush);color:var(--prune)">En attente de vérification</span>
      <p class="note" style="margin-top:10px">C'est noté : on vérifie la réception et débloque ton accès sous peu, sans action de ta part.</p>
    </div>`;
  }
  if (c.instructions && state.pricingConfig?.paymentProvider === "momo_manual") {
    return `<div class="card" style="margin-top:16px;max-width:460px">
      <span class="dev-badge">Paiement MTN MoMo</span>
      <p class="note" style="margin-top:10px">${esc(c.instructions)}</p>
      <label style="font-size:12.5px;color:var(--gris);margin-top:12px;display:block">Référence ou numéro utilisé (optionnel, aide à vérifier plus vite)</label>
      <input class="inp" id="momo-ref" placeholder="Ex : nom sur MoMo, référence de transaction">
      <button class="btn" style="margin-top:14px" data-act="momo-mark-sent" ${c.busy ? "disabled" : ""}>${c.busy ? "…" : "J'ai payé"}</button>
    </div>`;
  }
  if (c.instructions) {
    return `<div class="card dev-panel" style="margin-top:16px;max-width:460px">
      <span class="dev-badge">Bac à sable, aucun paiement réel</span>
      <p class="note" style="margin-top:10px">${c.instructions}</p>
      <div class="hero-actions" style="margin-top:14px">
        <button class="btn" data-act="dev-resolve" data-outcome="successful">Résoudre en succès</button>
        <button class="btn ghost" data-act="dev-resolve" data-outcome="failed">Résoudre en échec</button>
      </div>
    </div>`;
  }
  return "";
}

export function Checkout(): string {
  const s = summary();
  return `<div class="shell">${Side("subscription")}<main class="main checkout-page">
    <h1 class="hi">Récapitulatif</h1>
    <div class="card" style="margin-top:22px;max-width:460px">
      <div class="kv"><span>${s.sub || "Commande"}</span><b>${s.title}</b></div>
      <div class="kv"><span>Montant</span><b class="money">${s.price}</b></div>
    </div>
    ${paymentPanel()}
    <button class="btn ghost sm" style="margin-top:18px" data-go="pricing">← Changer d'offre</button>
  </main></div>`;
}
