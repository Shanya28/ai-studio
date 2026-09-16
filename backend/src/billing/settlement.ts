import { store, type PaymentProviderId, type PaymentStatus } from "../store/index.js";
import { packById } from "../domain/pricing.js";
import { grantCredits } from "./credit-service.js";
import { activateFromPayment } from "./subscription-service.js";

/**
 * Point de passage unique pour régler un paiement, que l'appelant soit un vrai webhook
 * (phase 2) ou le déclencheur bac à sable en développement (phase 1) : la logique métier
 * ne diverge jamais selon le fournisseur, seule la vérification de signature en amont diffère.
 *
 * L'exclusivité repose sur claimWebhookEvent (contrainte unique en base), appelé avant tout
 * effet de bord : deux livraisons concurrentes du même évènement ne peuvent jamais octroyer
 * les crédits ou activer l'abonnement deux fois. Limite connue en phase 1 : sans transaction
 * unique enveloppant claim + statut + octroi (le Store actuel ne l'expose pas), un crash au
 * milieu du traitement peut laisser l'évènement revendiqué sans que l'effet ait eu lieu ; une
 * vraie transaction Postgres est à ajouter avant de brancher un prestataire réel en phase 2.
 */
export async function settlePayment(
  paymentId: string,
  eventId: string,
  outcome: Extract<PaymentStatus, "successful" | "failed" | "cancelled">,
  provider: PaymentProviderId,
  providerRef: string
): Promise<{ alreadyProcessed: boolean }> {
  const payment = await store.getPayment(paymentId);
  if (!payment) throw new Error("Paiement introuvable");

  const claimed = await store.claimWebhookEvent(provider, eventId, paymentId);
  if (!claimed) return { alreadyProcessed: true };

  await store.updatePaymentStatus(paymentId, outcome, providerRef);
  if (outcome === "successful") {
    if (payment.kind === "subscription") {
      await activateFromPayment({ ...payment, status: "successful" });
    } else {
      const pack = packById(payment.packId!);
      await grantCredits(payment.userId, pack.credits, `credit_pack:${payment.packId}`, payment.id);
    }
  }
  return { alreadyProcessed: false };
}
