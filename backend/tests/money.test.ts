import { test } from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../src/ai/orchestrator.js";

test("Money Studio : parcours Budget génère budgetPlan avec postes et enveloppes cohérents", async () => {
  const p = await createProject("u1", "mon budget mensuel avec un salaire de 150000 FCFA", {
    studio: "money",
    type: "budget",
  });
  assert.equal(p.studio, "money");
  assert.equal(p.type, "budget");
  assert.ok(p.modules.budgetPlan, "module budgetPlan généré");
  assert.ok(p.modules.budgetPlan.postes.length >= 3, "postes de dépenses présents");
  assert.ok(p.modules.budgetPlan.enveloppes.length >= 2, "enveloppes présentes");
  assert.ok(p.modules.budgetPlan.conseilsOptimisation.length >= 2, "conseils présents");
  assert.ok(p.checkTotal >= 3, "checkTotal calculé pour les postes");
});

test("Money Studio : parcours Business génère businessPlan avec marges et seuil de rentabilité", async () => {
  const p = await createProject("u1", "calculer la rentabilité de ma vente de sacs à main artisanaux", {
    studio: "money",
    type: "business",
  });
  assert.equal(p.studio, "money");
  assert.equal(p.type, "business");
  assert.ok(p.modules.businessPlan, "module businessPlan généré");
  assert.ok(p.modules.businessPlan.coutRevientUnitaire > 0);
  assert.ok(p.modules.businessPlan.prixVenteConseille > p.modules.businessPlan.coutRevientUnitaire);
  assert.ok(p.modules.businessPlan.margeUnitaireFcfa > 0);
  assert.ok(p.modules.businessPlan.pointMortUnitesParMois >= 0);
  assert.ok(p.modules.businessPlan.leviersRentabilite.length >= 2);
});

test("Money Studio : parcours Épargne génère savingsPlan avec challenge et coussin de sécurité", async () => {
  const p = await createProject("u1", "économiser 200 000 FCFA pour un fonds de sécurité", {
    studio: "money",
    type: "savings",
  });
  assert.equal(p.studio, "money");
  assert.equal(p.type, "savings");
  assert.ok(p.modules.savingsPlan, "module savingsPlan généré");
  assert.ok(p.modules.savingsPlan.montantCible >= 1000);
  assert.ok(p.modules.savingsPlan.challenge.length >= 3);
  assert.ok(p.modules.savingsPlan.reglesAntiDepenses.length >= 2);
});
