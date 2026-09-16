import { test } from "node:test";
import assert from "node:assert/strict";
import { computeExpiry, isSubscriptionActive, creditBalance, canAfford, yearlySavingsFcfa, yearlySavingsPercent } from "../src/domain/billing.js";
import { planByCode, packById, creditCostOf } from "../src/domain/pricing.js";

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

test("le solde de crédits additionne les octrois et soustrait les dépenses", () => {
  assert.equal(creditBalance([]), 0);
  assert.equal(creditBalance([{ delta: 20 }, { delta: -2 }, { delta: 100 }, { delta: -50 }]), 68);
});

test("canAfford compare le solde au coût exact", () => {
  assert.equal(canAfford(10, 12), false);
  assert.equal(canAfford(12, 12), true);
});

test("l'offre annuelle Creator affiche l'économie réelle par rapport au mensuel", () => {
  const creator = planByCode("creator");
  assert.equal(yearlySavingsFcfa(creator), 7800);
  assert.equal(yearlySavingsPercent(creator), 17);
});

test("l'offre Free n'a pas d'économie annuelle (déjà gratuite)", () => {
  assert.equal(yearlySavingsFcfa(planByCode("free")), 0);
  assert.equal(yearlySavingsPercent(planByCode("free")), 0);
});

test("un code d'offre ou de pack inconnu lève une erreur explicite", () => {
  assert.throws(() => planByCode("pro" as any));
  assert.throws(() => packById("pack-9999"));
  assert.throws(() => creditCostOf("action.inconnue"));
});

test("le coût de la régénération de module est bien défini", () => {
  assert.equal(creditCostOf("module.regenerate"), 2);
});
