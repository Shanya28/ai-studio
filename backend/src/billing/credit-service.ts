import { store } from "../store/index.js";
import { creditCostOf } from "../domain/pricing.js";

export class InsufficientCreditsError extends Error {
  creditsNeeded: number;
  constructor(action: string, needed: number) {
    super(`Crédits insuffisants pour ${action}`);
    this.name = "InsufficientCreditsError";
    this.creditsNeeded = needed;
  }
}

export const getBalance = (userId: string): Promise<number> => store.getCreditBalance(userId);

export function grantCredits(userId: string, delta: number, reason: string, paymentId: string | null = null) {
  if (delta <= 0) throw new Error("grantCredits attend un montant positif");
  return store.addCreditLedgerEntry({ userId, delta, reason, paymentId });
}

/** Dépense atomique : lève InsufficientCreditsError plutôt que de laisser passer une
    action gratuite. À appeler avant l'effet de bord, jamais après. */
export async function spendCredits(userId: string, action: string): Promise<void> {
  const cost = creditCostOf(action);
  const ok = await store.spendCredits(userId, cost, `ai:${action}`);
  if (!ok) throw new InsufficientCreditsError(action, cost);
}

/** Remboursement explicite si l'action échoue après la dépense : une entrée positive tracée
    dans le grand livre, jamais un correctif silencieux du solde. */
export function refundCredits(userId: string, action: string) {
  return grantCredits(userId, creditCostOf(action), `refund:${action}`);
}
