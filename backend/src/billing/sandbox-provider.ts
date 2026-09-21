import type { PaymentService } from "./payment-service.js";

/**
 * Fournisseur de développement. Il ne fait aucun appel réseau et ne marque jamais un paiement
 * réussi : un paiement reste "en attente" tant qu'il n'est pas résolu explicitement via
 * POST /billing/_dev/resolve (voir http/billing.routes.ts), une route elle-même gardée pour
 * n'être jamais atteignable en production ou une fois un vrai prestataire configuré.
 * Même esprit que ai/mock.ts et les photos « non générées » sans identifiants Cloudflare : un mode explicite, jamais un succès
 * silencieux fabriqué de toutes pièces.
 */
export const sandboxProvider: PaymentService = {
  async startCheckout(req) {
    return {
      paymentId: req.paymentId,
      status: "pending",
      redirectUrl: null,
      instructions: "Mode bac à sable : ce paiement reste en attente tant qu'il n'est pas résolu explicitement, aucun prestataire réel n'est branché.",
    };
  },
  verifyWebhookSignature() {
    throw new Error("Non applicable en mode bac à sable : aucun webhook externe ne signe quoi que ce soit ici.");
  },
};
