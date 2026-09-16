import { store, type SubscriptionRow, type PaymentRow } from "../store/index.js";
import { computeExpiry, isSubscriptionActive } from "../domain/billing.js";
import { planByCode } from "../domain/pricing.js";
import { grantCredits } from "./credit-service.js";

/** Lit l'état de l'abonnement. Bascule paresseuse vers Free si l'échéance est dépassée :
    pas de tâche planifiée en phase 1 (voir le plan), mais ne touche jamais aux projets
    ou créations existantes, seules les fonctionnalités premium se reverrouillent. */
export async function getStatus(userId: string): Promise<SubscriptionRow> {
  const row = await store.getSubscription(userId);
  if (row.status === "active" && row.planCode !== "free" && !isSubscriptionActive(row)) {
    const reverted: SubscriptionRow = { ...row, planCode: "free", status: "expired" };
    await store.upsertSubscription(reverted);
    return reverted;
  }
  return row;
}

export async function isPremium(userId: string): Promise<boolean> {
  const s = await getStatus(userId);
  return s.planCode === "creator" && isSubscriptionActive(s);
}

export async function activateFromPayment(payment: PaymentRow): Promise<void> {
  if (payment.kind !== "subscription" || !payment.planCode || !payment.period)
    throw new Error("Paiement d'abonnement incomplet");
  const startedAt = new Date();
  const expiresAt = computeExpiry(startedAt, payment.period);
  await store.upsertSubscription({
    userId: payment.userId,
    planCode: payment.planCode,
    status: "active",
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    period: payment.period,
    lastPaymentId: payment.id,
  });
  const plan = planByCode(payment.planCode);
  await grantCredits(payment.userId, plan.monthlyCredits, `subscription_grant:${payment.planCode}`, payment.id);
}
