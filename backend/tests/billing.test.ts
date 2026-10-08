import { test } from "node:test";
import assert from "node:assert/strict";
import { computeExpiry, isSubscriptionActive, projectAccess, yearlySavingsFcfa, yearlySavingsPercent } from "../src/domain/billing.js";
import { planByCode, projectPrice } from "../src/domain/pricing.js";

test("l'échéance se cale sur la fin du mois quand le mois visé est plus court", () => {
  assert.equal(computeExpiry(new Date("2026-01-31T00:00:00Z"), "monthly").toISOString().slice(0, 10), "2026-02-28");
  assert.equal(computeExpiry(new Date("2026-01-15T00:00:00Z"), "monthly").toISOString().slice(0, 10), "2026-02-15");
});

test("l'échéance annuelle se cale sur une année bissextile", () => {
  assert.equal(computeExpiry(new Date("2024-02-29T00:00:00Z"), "yearly").toISOString().slice(0, 10), "2025-02-28");
  assert.equal(computeExpiry(new Date("2026-01-15T00:00:00Z"), "yearly").toISOString().slice(0, 10), "2027-01-15");
});

test("un abonnement actif dont l'échéance est passée n'est plus considéré actif", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  assert.equal(isSubscriptionActive({ status: "active", expiresAt: "2026-05-01T00:00:00Z" }, now), false);
  assert.equal(isSubscriptionActive({ status: "active", expiresAt: "2026-07-01T00:00:00Z" }, now), true);
});

test("l'offre Free sans échéance reste active, un abonnement annulé jamais", () => {
  assert.equal(isSubscriptionActive({ status: "active", expiresAt: null }), true);
  assert.equal(isSubscriptionActive({ status: "cancelled", expiresAt: "2099-01-01T00:00:00Z" }), false);
});

test("règle d'accès : Beauty toujours gratuit, le premier Event gratuit avec mention, le deuxième à payer", () => {
  assert.deepEqual(projectAccess({ studio: "beauty", rank: 7, paid: false, premium: false }), { unlocked: true, reason: "free_studio", priceFcfa: null, branding: false });
  assert.deepEqual(projectAccess({ studio: "event", rank: 0, paid: false, premium: false }), { unlocked: true, reason: "free_allowance", priceFcfa: null, branding: true });
  assert.deepEqual(projectAccess({ studio: "event", rank: 1, paid: false, premium: false }), { unlocked: false, reason: "locked", priceFcfa: 1500, branding: true });
});

test("règle d'accès : Brand se paie dès le premier projet, un projet payé ou une Créatrice n'ont ni verrou ni mention", () => {
  assert.deepEqual(projectAccess({ studio: "brand", rank: 0, paid: false, premium: false }), { unlocked: false, reason: "locked", priceFcfa: 3000, branding: true });
  assert.deepEqual(projectAccess({ studio: "brand", rank: 0, paid: true, premium: false }), { unlocked: true, reason: "paid", priceFcfa: null, branding: false });
  assert.deepEqual(projectAccess({ studio: "event", rank: 5, paid: false, premium: true }), { unlocked: true, reason: "premium", priceFcfa: null, branding: false });
});

test("règle de lancement : tous les studios et cérémonies sont 100% offerts et débloqués (launchFree: true)", () => {
  assert.deepEqual(projectAccess({ studio: "brand", rank: 10, paid: false, premium: false, launchFree: true }), { unlocked: true, reason: "launch_free", priceFcfa: null, branding: false });
  assert.deepEqual(projectAccess({ studio: "event", rank: 5, paid: false, premium: false, ceremony: true, launchFree: true }), { unlocked: true, reason: "launch_free", priceFcfa: null, branding: false });
});

test("l'offre annuelle Créatrice affiche l'économie réelle par rapport au mensuel", () => {
  const creator = planByCode("creator");
  assert.equal(yearlySavingsFcfa(creator), 9800);
  assert.equal(yearlySavingsPercent(creator), 17);
});

test("l'offre Free n'a pas d'économie annuelle (déjà gratuite)", () => {
  assert.equal(yearlySavingsFcfa(planByCode("free")), 0);
  assert.equal(yearlySavingsPercent(planByCode("free")), 0);
});

test("un code d'offre inconnu ou un prix pour Beauty lèvent une erreur explicite", () => {
  assert.throws(() => planByCode("pro" as any));
  assert.throws(() => projectPrice("beauty"));
  assert.equal(projectPrice("event"), 1500);
  assert.equal(projectPrice("brand"), 3000);
});
