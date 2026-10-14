import { state, esc } from "../state";
import { priceFcfa } from "../lib/palettes";
import { Side } from "./side";
import { whatsappLink } from "../lib/whatsapp";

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
  if (c.kind === "project") {
    const price = c.amountFcfa ?? (c.projectStudio && cfg ? cfg.projectPrices[c.projectStudio] : null);
    return {
      title: c.projectTitle ? `« ${c.projectTitle} »` : "Projet",
      sub: c.projectStudio === "brand" ? "Débloquer ce projet Brand" : state.projects.find(x => x.id === c.projectId)?.ceremony ? "Débloquer cette cérémonie" : "Débloquer ce projet Event",
      price: price != null ? priceFcfa(price) : "",
    };
  }
  const sub = c.period === "monthly" ? "Facturation mensuelle" : "Facturation annuelle";
  if (c.amountFcfa != null) return { title: "Offre Créatrice", sub, price: priceFcfa(c.amountFcfa) };
  if (cfg) {
    const plan = cfg.plans.find(p => p.code === "creator")!;
    return { title: "Offre Créatrice", sub, price: priceFcfa(c.period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa) };
  }
  return { title: "Sélection", sub: "", price: "" };
}

function paymentPanel(): string {
  const c = state.checkout;
  if (!c.paymentId) {
    return `<div class="card" style="margin-top:16px;max-width:460px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <h3 style="font-size:16px;margin:0">Moyen de paiement</h3>
        <span class="pill" style="background:rgba(46,125,50,0.12);color:#2E7D32;font-size:11px;font-weight:600">KKiaPay Sécurisé</span>
      </div>
      <p style="font-size:12.5px;color:var(--gris);margin:0 0 14px">Choisis ton mode de règlement : le guichet officiel KKiaPay s'ouvrira pour valider la transaction.</p>
      <div class="pm-grid">${methodsFor().map(m => `
        <button class="pm-chip ${c.method === m.id ? "on" : ""}" data-pm="${m.id}">
          <b>${m.label}</b><small>${m.hint}</small></button>`).join("")}</div>
      <button class="btn" style="margin-top:16px;width:100%" data-act="start-checkout" ${c.busy ? "disabled" : ""}>
        ${c.busy ? "Ouverture de KKiaPay…" : "Payer avec KKiaPay"}</button>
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
  if (state.pricingConfig?.paymentProvider === "kkiapay") {
    return `<div class="card" style="margin-top:16px;max-width:460px">
      <span class="dev-badge" style="background:rgba(46,125,50,0.12);color:#2E7D32;border:1px solid rgba(46,125,50,0.25)">Paiement KKiaPay</span>
      <p class="note" style="margin-top:10px">La fenêtre sécurisée KKiaPay est ouverte. Renseigne ton numéro Mobile Money ou ta carte pour valider ton accès.</p>
      <button class="btn" style="margin-top:14px" data-act="start-checkout" ${c.busy ? "disabled" : ""}>${c.busy ? "En attente…" : "Rouvrir la fenêtre de paiement"}</button>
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

/** La peur de l'arnaque freine le paiement MoMo à distance : une personne joignable rassure. */
function helpLine(s: { title: string; sub: string; price: string }): string {
  const link = whatsappLink("Écris-moi sur WhatsApp", `Bonjour, j'ai une question sur mon paiement : ${s.sub || "commande"} ${s.title} ${s.price}.`.replace(/\s+/g, " ").trim());
  return link ? `<p class="note" style="margin-top:14px;max-width:460px">Une question ou un souci avec le paiement ? ${link}, je réponds moi-même.</p>` : "";
}

export function Checkout(): string {
  const s = summary();
  const isLaunch = !!state.pricingConfig?.launchFree;
  return `<div class="shell">${Side("subscription")}<main class="main checkout-page">
    <h1 class="hi">Paiement & Abonnement</h1>
    <div class="card" style="margin-top:22px;max-width:460px">
      <div class="kv"><span>${s.sub || "Commande"}</span><b>${s.title}</b></div>
      <div class="kv"><span>Montant</span><b class="money">${s.price || "4 900 FCFA"}</b></div>
    </div>
    ${isLaunch ? `
      <div class="card" style="margin-top:14px;max-width:460px;background:rgba(46,125,50,0.06);border:1px solid rgba(46,125,50,0.22);padding:12px 14px;border-radius:12px">
        <div style="display:flex;align-items:center;gap:6px">
          <span class="pill" style="background:#2E7D32;color:#fff;font-size:10.5px;font-weight:600">Accès Lancement</span>
          <b style="color:#2E7D32;font-size:12.5px">Studios 100% offerts</b>
        </div>
        <p style="font-size:12px;color:var(--gris);margin:4px 0 0">Pendant le lancement, tout est utilisable gratuitement. Tu peux aussi tester le paiement KKiaPay ci-dessous en direct.</p>
      </div>` : ""}
    ${paymentPanel()}
    ${helpLine(s)}
    <button class="btn ghost sm" style="margin-top:18px" data-go="${state.checkout.kind === "project" ? "project" : "pricing"}">← Retour</button>
  </main></div>`;
}
