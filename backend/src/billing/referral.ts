import { randomBytes } from "crypto";
import { store } from "../store/index.js";
import { REFERRAL_TARGET, isSubscriptionActive, referralRewardExpiry } from "../domain/billing.js";
import { LAUNCH_FREE_UNTIL, isLaunchFreeActive } from "../domain/pricing.js";
import { getStatus } from "./subscription-service.js";

/**
 * Parrainage : chaque compte a un code (8 caractères, tirés au hasard, jamais déduit du nom).
 * Une inscription par son lien pose referredBy. Quand REFERRAL_TARGET filleules ont confirmé
 * leur email et créé un projet, la marraine reçoit un mois Créatrice, une seule fois
 * (claimReferralReward). Tout se compte côté serveur : avant, le compteur venait des
 * préférences du compte, que le client écrit lui-même, et rien n'accordait jamais le mois promis.
 */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => [...randomBytes(8)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
export const REFERRAL_CODE = /^[a-z0-9]{8}$/;

export async function referralCodeOf(userId: string): Promise<string> {
  const user = await store.findUserById(userId);
  return user?.referralCode ?? store.ensureReferralCode(userId, newCode());
}

/** La marraine d'un code, si le code existe (sinon l'inscription se fait sans parrainage). */
export async function referrerOf(code: string | undefined): Promise<string | null> {
  if (!code || !REFERRAL_CODE.test(code)) return null;
  return (await store.findUserByReferralCode(code))?.id ?? null;
}

/** Accorde le mois offert si le compte y a droit et ne l'a pas encore eu. Appelée quand une
    filleule crée un projet (projects.routes.ts) et quand la marraine ouvre sa page. */
export async function maybeGrantReferral(userId: string): Promise<void> {
  if ((await store.countQualifiedReferrals(userId)) < REFERRAL_TARGET) return;
  if (!(await store.claimReferralReward(userId))) return;
  const sub = await getStatus(userId);
  const current = sub.planCode === "creator" && isSubscriptionActive(sub) && sub.expiresAt ? new Date(sub.expiresAt) : null;
  const now = new Date();
  const expiresAt = referralRewardExpiry(now, isLaunchFreeActive(now) ? new Date(LAUNCH_FREE_UNTIL) : null, current);
  await store.upsertSubscription({
    userId, planCode: "creator", status: "active",
    startedAt: sub.planCode === "creator" && sub.startedAt ? sub.startedAt : now.toISOString(),
    expiresAt: expiresAt.toISOString(), period: "monthly", lastPaymentId: sub.lastPaymentId ?? null,
  });
}

export async function referralStatus(userId: string) {
  await maybeGrantReferral(userId);
  const user = await store.findUserById(userId);
  return {
    code: await referralCodeOf(userId),
    count: await store.countQualifiedReferrals(userId),
    target: REFERRAL_TARGET,
    rewardGrantedAt: user?.referralRewardAt ?? null,
    rewardExpiresAt: user?.referralRewardAt ? (await getStatus(userId)).expiresAt : null,
  };
}
