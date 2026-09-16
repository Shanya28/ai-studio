import type { PaymentMethod } from "../store/index.js";

export type CheckoutRequest = {
  paymentId: string;
  amountFcfa: number;
  method: PaymentMethod;
  userId: string;
  description: string;
  returnUrl: string;
};

export type CheckoutSession = {
  paymentId: string;
  status: "pending";
  /** URL de paiement hébergée à ouvrir chez le prestataire. Null en bac à sable. */
  redirectUrl: string | null;
  /** Texte affiché à la place d'une vraie redirection, uniquement en bac à sable. */
  instructions: string | null;
};

export type WebhookEvent = {
  eventId: string;
  providerRef: string;
  paymentId: string;
  status: "successful" | "failed" | "cancelled";
};

/**
 * Contrat que tout fournisseur de paiement doit respecter. startCheckout ne renvoie jamais
 * "successful" : au mieux "pending", la confirmation vient toujours d'un webhook vérifié.
 * Voir sandbox-provider.ts (aucun prestataire réel) et kkiapay-provider.ts (branchement futur).
 */
export interface PaymentService {
  startCheckout(req: CheckoutRequest): Promise<CheckoutSession>;
  /** Vérifie la signature d'un webhook entrant et lève si elle est invalide. */
  verifyWebhookSignature(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookEvent;
}
