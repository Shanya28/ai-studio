/** Arithmétique de la facturation. Même règle que money.ts : aucun modèle n'a le droit
    de faire ces calculs, seul le code ici décide des montants, dates et soldes réels. */

import type { PlanDef, BillingPeriod } from "./pricing.js";

export type SubscriptionStatus = "active" | "expired" | "cancelled";

/** Ajoute un mois ou un an à la date de départ, calé sur le dernier jour du mois si besoin
    (31 janvier + 1 mois → 28 février, pas 3 mars). */
export function computeExpiry(startedAt: Date, period: BillingPeriod): Date {
  const d = new Date(startedAt.getTime());
  const day = d.getUTCDate();
  if (period === "monthly") d.setUTCMonth(d.getUTCMonth() + 1);
  else d.setUTCFullYear(d.getUTCFullYear() + 1);
  if (d.getUTCDate() !== day) d.setUTCDate(0); // débordé dans le mois suivant : revenir au dernier jour du mois visé
  return d;
}

export function isSubscriptionActive(
  sub: { status: SubscriptionStatus; expiresAt: string | null },
  now: Date = new Date()
): boolean {
  if (sub.status !== "active") return false;
  if (!sub.expiresAt) return true; // offre Free : pas d'échéance
  return new Date(sub.expiresAt).getTime() > now.getTime();
}

/** Somme des mouvements du grand livre de crédits : positif = octroi/achat, négatif = dépense. */
export const creditBalance = (entries: { delta: number }[]): number =>
  entries.reduce((s, e) => s + e.delta, 0);

export const canAfford = (balance: number, cost: number): boolean => balance >= cost;

export const priceForPlan = (plan: PlanDef, period: BillingPeriod): number =>
  period === "monthly" ? plan.priceMonthlyFcfa : plan.priceYearlyFcfa;

/** Économie affichée sur l'offre annuelle : calculée ici, jamais assemblée dans le HTML. */
export const yearlySavingsFcfa = (plan: PlanDef): number =>
  Math.max(0, plan.priceMonthlyFcfa * 12 - plan.priceYearlyFcfa);

export function yearlySavingsPercent(plan: PlanDef): number {
  const full = plan.priceMonthlyFcfa * 12;
  if (full <= 0) return 0;
  return Math.round((yearlySavingsFcfa(plan) / full) * 100);
}
