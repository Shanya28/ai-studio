import type { PaymentService } from "./payment-service.js";

/**
 * Point de branchement futur (phase 2), pas une intégration réelle. Kkiapay est un prestataire
 * béninois qui couvre Mobile Money (MTN, Moov) et carte, cohérent avec le positionnement
 * Cotonou du produit, mais rien n'est câblé tant qu'aucun compte n'existe. Les deux méthodes
 * lèvent volontairement plutôt que de fabriquer un faux succès si jamais ce fournisseur
 * est sélectionné (KKIAPAY_SECRET renseignée) sans être réellement implémenté.
 *
 * Une vraie implémentation appellerait l'API d'initialisation de transaction Kkiapay et
 * renverrait leur URL de widget/checkout hébergé comme redirectUrl, et verifyWebhookSignature
 * calculerait un HMAC sur le corps brut avec KKIAPAY_SECRET, à comparer à leur en-tête de
 * signature.
 */
export const kkiapayProvider: PaymentService = {
  async startCheckout() {
    throw new Error("Fournisseur Kkiapay non configuré : à implémenter en phase 2");
  },
  verifyWebhookSignature() {
    throw new Error("Fournisseur Kkiapay non configuré : à implémenter en phase 2");
  },
};
