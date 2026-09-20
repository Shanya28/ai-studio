import type { PaymentService } from "./payment-service.js";
import { env } from "../env.js";
import { formatMoney } from "../domain/money.js";

/**
 * Pas d'agrégateur (Kkiapay) branché : la cliente paie à la main depuis son appli MTN MoMo vers
 * MOMO_MANUAL_NUMBER, indique qu'elle a payé (POST /billing/momo/mark-sent, passe le paiement en
 * "processing"), et l'opératrice confirme à la main après vérification dans son appli MoMo
 * (POST /admin/paiements/:id/confirmer, voir http/admin.routes.ts). Comme sandbox-provider.ts :
 * jamais de succès automatique, seulement "pending" avec des instructions à afficher.
 */
export const momoManualProvider: PaymentService = {
  async startCheckout(req) {
    return {
      paymentId: req.paymentId,
      status: "pending",
      redirectUrl: null,
      instructions: `Envoie ${formatMoney(req.amountFcfa)} au ${env.momoManualNumber} depuis ton appli MTN MoMo, puis confirme ci-dessous. On vérifie et débloque ton accès sous peu.`,
    };
  },
  verifyWebhookSignature() {
    throw new Error("Non applicable : aucun webhook, la confirmation est manuelle (voir http/admin.routes.ts).");
  },
};
