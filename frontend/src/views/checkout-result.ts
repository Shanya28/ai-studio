import { state, esc } from "../state";
import { Side } from "./side";

export function CheckoutSuccess(): string {
  const c = state.checkout, project = c.kind === "project";
  return `<div class="shell">${Side("subscription")}<main class="main">
    <div class="gen-wrap" style="min-height:50vh">
      <p class="hero-eyebrow">✦ C'est parti</p>
      <h1 class="hi">Paiement confirmé</h1>
      <p class="sub">${project ? `Ton projet « ${esc(c.projectTitle || "")} » est débloqué : tout est là, sans mention, à retravailler à volonté.` : "Ton offre Créatrice est active : projets Event et Brand illimités, sans mention."}</p>
      <div class="hero-actions" style="margin-top:20px">
        ${project ? `<button class="btn" data-open="${esc(c.projectId || "")}">Ouvrir mon projet →</button>` : `<button class="btn" data-go="create">Commencer à créer →</button>`}
        <button class="btn ghost" data-go="subscription">Voir mes paiements</button>
      </div>
    </div>
  </main></div>`;
}

export function CheckoutFailure(): string {
  return `<div class="shell">${Side("subscription")}<main class="main">
    <div class="gen-wrap" style="min-height:50vh">
      <h1 class="hi">Le paiement n'a pas pu être finalisé</h1>
      <p class="sub">Rien n'a été activé ni débloqué, et rien ne t'a été débité.</p>
      <div class="hero-actions" style="margin-top:20px">
        <button class="btn" data-act="retry-checkout">Réessayer</button>
        <button class="btn ghost" data-act="change-method">Changer de moyen de paiement</button>
      </div>
    </div>
  </main></div>`;
}
