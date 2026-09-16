import { state } from "../state";
import { Side } from "./side";

export function CheckoutSuccess(): string {
  const b = state.billing;
  return `<div class="shell">${Side("subscription")}<main class="main">
    <div class="gen-wrap" style="min-height:50vh">
      <p class="hero-eyebrow">✦ C'est parti</p>
      <h1 class="hi">Paiement confirmé</h1>
      <p class="sub">${b?.plan === "creator" ? "Ton offre Creator est active." : "Tes crédits ont été ajoutés."}
        ${b ? ` Solde actuel : ${b.creditBalance} crédits.` : ""}</p>
      <div class="hero-actions" style="margin-top:20px">
        <button class="btn" data-go="create">Commencer à créer →</button>
        <button class="btn ghost" data-go="subscription">Voir mon abonnement</button>
      </div>
    </div>
  </main></div>`;
}

export function CheckoutFailure(): string {
  return `<div class="shell">${Side("subscription")}<main class="main">
    <div class="gen-wrap" style="min-height:50vh">
      <h1 class="hi">Le paiement n'a pas pu être finalisé</h1>
      <p class="sub">Aucun abonnement n'a été activé et aucun crédit n'a été débité.</p>
      <div class="hero-actions" style="margin-top:20px">
        <button class="btn" data-act="retry-checkout">Réessayer</button>
        <button class="btn ghost" data-act="change-method">Changer de moyen de paiement</button>
      </div>
    </div>
  </main></div>`;
}
