import { timingSafeEqual } from "crypto";
import { env } from "../env.js";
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

  /**
   * La doc KKiaPay ne dit pas comment se calcule l'en-tête x-kkiapay-secret : il est comparé au
   * secret de hachage du tableau de bord (KKIAPAY_WEBHOOK_SECRET) quand celui-ci est configuré,
   * mais ce n'est qu'une première barrière. Le statut du corps n'est jamais cru : le webhook
   * (billing.routes.ts) relit chaque transaction chez KKiaPay avant de régler quoi que ce soit.
   */
  verifyWebhookSignature(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookEvent {
    if (env.kkiapayWebhookSecret) {
      const got = Buffer.from(String(headers["x-kkiapay-secret"] ?? ""));
      const want = Buffer.from(env.kkiapayWebhookSecret);
      if (got.length !== want.length || !timingSafeEqual(got, want)) throw new Error("Signature KKiaPay invalide");
    }
    let json: any;
    try { json = JSON.parse(rawBody.toString("utf-8")); } catch { throw new Error("Payload webhook KKiaPay invalide"); }
    const transactionId = typeof json?.transactionId === "string" ? json.transactionId : "";
    if (!transactionId) throw new Error("Webhook KKiaPay sans transactionId");
    // Le widget transmet { paymentId } dans `data` (frontend/src/lib/kkiapay.ts) : KKiaPay le
    // renvoie dans stateData, objet ou chaîne JSON selon les cas.
    let state = json.stateData ?? json.data ?? {};
    if (typeof state === "string") { try { state = JSON.parse(state); } catch { state = {}; } }
    const paymentId = String(state?.paymentId ?? json.paymentId ?? "");
    return { eventId: transactionId, providerRef: transactionId, paymentId, status: json.isPaymentSucces === true ? "successful" : "failed" };
  },
};
