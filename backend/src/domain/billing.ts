/** Arithmétique de la facturation. Même règle que money.ts : aucun modèle n'a le droit
    de faire ces calculs, seul le code ici décide des montants, dates et soldes réels. */

import { PROJECT_PRICES, FREE_FULL_PROJECTS, CEREMONY_PRICE, type PlanDef, type BillingPeriod, type StudioId } from "./pricing.js";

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

/** Parrainage : filleules qualifiées (email confirmé, un projet créé) pour le mois offert. */
export const REFERRAL_TARGET = 5;

/** Fin du mois Créatrice offert par le parrainage. Il s'ajoute à ce qu'elle a déjà : après un
    abonnement en cours, sinon après le lancement gratuit (pendant lequel tout est déjà ouvert,
    un mois offert maintenant ne lui servirait à rien), sinon à partir d'aujourd'hui. Pur, testé. */
export function referralRewardExpiry(now: Date, launchFreeUntil: Date | null, currentExpiry: Date | null): Date {
  const starts = [now, launchFreeUntil, currentExpiry].filter((d): d is Date => !!d && d.getTime() >= now.getTime());
  const start = new Date(Math.max(...starts.map((d) => d.getTime())));
  return computeExpiry(start, "monthly");
}

export function isSubscriptionActive(
  sub: { status: SubscriptionStatus; expiresAt: string | null },
  now: Date = new Date()
): boolean {
  if (sub.status !== "active") return false;
  if (!sub.expiresAt) return true; // offre Free : pas d'échéance
  return new Date(sub.expiresAt).getTime() > now.getTime();
}

/** Pourquoi un projet est accessible en entier, ou ne l'est pas. */
export type AccessReason = "free_studio" | "free_allowance" | "paid" | "premium" | "locked" | "launch_free";
export type ProjectAccess = {
  unlocked: boolean;
  reason: AccessReason;
  /** Prix pour débloquer ce projet à l'unité, null si rien à payer (déjà ouvert ou Beauty). */
  priceFcfa: number | null;
  /** Mention « Créé avec Wura » sur la page publique : gratuit oui, payé ou Créatrice non. */
  branding: boolean;
};

/** Règle d'accès à un projet, pure et testée. `rank` est la position du projet parmi ceux du
    même studio de la même utilisatrice, par ordre de création (0 = le premier créé) : c'est
    lui qui décide si le projet fait partie des gratuits, jamais une date ou un hasard. Une
    cérémonie n'est jamais offerte : elle se débloque à CEREMONY_PRICE ou par l'offre Créatrice.
    Pendant la période de lancement (launchFree: true), tout est 100% offert et ouvert. */
export function projectAccess(input: {
  studio: StudioId;
  rank: number;
  paid: boolean;
  premium: boolean;
  ceremony?: boolean;
  launchFree?: boolean;
}): ProjectAccess {
  const { studio, rank, paid, premium, launchFree = false } = input;
  if (launchFree) return { unlocked: true, reason: "launch_free", priceFcfa: null, branding: false };
  if (premium) return { unlocked: true, reason: "premium", priceFcfa: null, branding: false };
  if (PROJECT_PRICES[studio] == null) return { unlocked: true, reason: "free_studio", priceFcfa: null, branding: false };
  if (paid) return { unlocked: true, reason: "paid", priceFcfa: null, branding: false };
  if (studio === "event" && input.ceremony) return { unlocked: false, reason: "locked", priceFcfa: CEREMONY_PRICE, branding: true };
  if (rank < FREE_FULL_PROJECTS[studio]) return { unlocked: true, reason: "free_allowance", priceFcfa: null, branding: true };
  return { unlocked: false, reason: "locked", priceFcfa: PROJECT_PRICES[studio], branding: true };
}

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
