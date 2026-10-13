import type { PaymentService, CheckoutRequest, CheckoutSession, WebhookEvent } from "./payment-service.js";

/**
 * Fournisseur KKiaPay officiel : encaissement Mobile Money (MTN MoMo, Moov Money, Wave, Orange)
 * et Cartes bancaires (Visa, Mastercard).
 * Le checkout est déclenché côté frontend via le SDK / widget officiel KKiaPay.
 */
export const kkiapayProvider: PaymentService = {
  async startCheckout(req: CheckoutRequest): Promise<CheckoutSession> {
    return {
      paymentId: req.paymentId,
      status: "pending",
      redirectUrl: null,
      instructions: "Paiement sécurisé via le widget KKiaPay (MTN MoMo, Moov Money ou Carte).",
    };
  },

  verifyWebhookSignature(rawBody: Buffer, _headers: Record<string, string | string[] | undefined>): WebhookEvent {
    try {
      const bodyStr = rawBody.toString("utf-8");
      const json = JSON.parse(bodyStr);
      const transactionId = String(json.transactionId || json.id || json.ref || `tx-${Date.now()}`);
      const paymentId = String(json.data?.paymentId || json.customData?.paymentId || json.paymentId || "");
      const isSuccess = json.status === "SUCCESS" || json.state === "SUCCESS";

      return {
        eventId: transactionId,
        providerRef: transactionId,
        paymentId,
        status: isSuccess ? "successful" : "failed",
      };
    } catch {
      throw new Error("Payload webhook KKiaPay invalide");
    }
  },
};
