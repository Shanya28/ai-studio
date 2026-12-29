import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMoney } from "../src/domain/money.js";
import { progress, slugify } from "../src/domain/progress.js";

test("la progression reste entre 30 et 95", () => {
  assert.equal(progress({}, 20), 30);
  assert.equal(progress({ a: true, b: false }, 2), 63);
  assert.equal(progress(Object.fromEntries(Array.from({ length: 25 }, (_, i) => [i, true])), 20), 95);
});

test("le lien public est lisible et sans accent", () => {
  assert.equal(slugify("Fleur d'Éclat 🎂 à Cotonou"), "fleur-d-eclat-a-cotonou");
});

test("les montants s'affichent en FCFA, arrondis à 500", () => {
  assert.match(formatMoney(150_100), /^150\s000 FCFA$/);
});

test("logo à la demande : le nom exact est donné au modèle, jamais généré à la création", async () => {
  const { onDemandPlan, imagePlan } = await import("../src/ai/images.js");
  const brand: any = { studio: "brand", title: "Peau de Lune", palette: "rose-or", type: null, modules: { visual: { logo: "monogramme", direction: "Doux et lumineux.", typo: ["Fraunces", "Inter"] } } };
  const [logo] = onDemandPlan(brand);
  assert.equal(logo!.key, "logo");
  assert.match(logo!.prompt, /« Peau de Lune », orthographié exactement ainsi/);
  assert.ok(!imagePlan(brand).some((i: any) => i.key === "logo"), "pas dans le plan de création");
});
