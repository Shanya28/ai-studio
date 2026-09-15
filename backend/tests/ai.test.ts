import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { toJsonSchema } from "../src/ai/client.js";
import { mockGenerate } from "../src/ai/mock.js";
import * as S from "../src/ai/schemas.js";
import { createProject, ask, applyOps, derive } from "../src/ai/orchestrator.js";

test("chaque schéma se convertit en JSON Schema exploitable par l'outil", () => {
  const js = toJsonSchema(S.BriefSchema);
  assert.equal(js.type, "object");
  assert.ok(js.required.includes("studio"));
  assert.deepEqual(js.properties.palette.enum, ["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"]);
  assert.equal(js.properties.guests.anyOf[1].type, "null");
  assert.equal(toJsonSchema(S.ThemeSchema).properties.concept.minLength, 40);
});

test("le fournisseur factice respecte tous les schémas de modules", async () => {
  const schemas: [string, z.ZodTypeAny][] = [
    ["theme", S.ThemeSchema], ["mood", S.MoodSchema], ["budgetSplit", S.BudgetSplitSchema],
    ["shopping", S.ShoppingSchema], ["food", S.FoodSchema], ["playlist", S.PlaylistSchema],
    ["schedule", S.ScheduleSchema], ["messages", S.MessagesSchema], ["checklist", S.ChecklistSchema],
    ["strategy", S.BrandStrategySchema], ["names", S.BrandNamesSchema], ["visual", S.BrandVisualSchema],
    ["products", S.BrandProductsSchema], ["social", S.BrandSocialSchema],
    ["profile", S.BeautyProfileSchema], ["routine", S.RoutineSchema], ["looks", S.LooksSchema],
  ];
  for (const [name, schema] of schemas) {
    const out = await mockGenerate(name, schema, "test");
    assert.doesNotThrow(() => schema.parse(out), `${name} invalide`);
  }
});

test("une sortie hors schéma est rejetée plutôt qu'affichée", () => {
  assert.equal(S.BudgetSplitSchema.safeParse({ lines: [{ cat: "A", share: 5, why: "" }] }).success, false);
  assert.equal(S.AssistantSchema.safeParse({ reply: "ok", focus: null, ops: [{ op: "inventé", value: 1 }] }).success, false);
});

test("un projet événement se crée entièrement et ses chiffres sont cohérents", async () => {
  const p = await createProject("u1", "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA");
  assert.equal(p.studio, "event");
  assert.equal(p.guests, 15);
  assert.equal(p.budget, 150_000);
  assert.equal(p.failed.length, 0);
  assert.equal(p.modules.budget.lines.reduce((s: number, l: any) => s + l.est, 0), 150_000);
  assert.ok(p.modules.shoppingList.length >= 3);
  assert.ok(p.modules.timeline[0].time.match(/^\d{2}:\d{2}$/));
  assert.match(p.link!, /^i\//);
  assert.equal(p.progress, 30);
});

test("changer le budget recalcule toutes les catégories", async () => {
  const p = await createProject("u1", "anniversaire 15 personnes budget 150 000 FCFA");
  const out = await ask(p, "je n'ai que 100 000 FCFA");
  assert.equal(p.budget, 100_000);
  assert.equal(p.modules.budget.lines.reduce((s: number, l: any) => s + l.est, 0), 100_000);
  assert.ok(out.reply.length > 3);
});

test("changer le nombre d'invitées recalcule les quantités", async () => {
  const p = await createProject("u1", "anniversaire 15 personnes budget 150 000 FCFA");
  const before = JSON.stringify(p.modules.shoppingList);
  await applyOps(p, [{ op: "setGuests", value: 40 }]);
  assert.notEqual(JSON.stringify(p.modules.shoppingList), before);
  assert.equal(p.guests, 40);
});

test("les dépenses saisies survivent à une régénération du budget", async () => {
  const p = await createProject("u1", "anniversaire 15 personnes budget 150 000 FCFA");
  const cat = p.modules.budget.lines[0].cat;
  p.modules.budget.lines[0].real = 12_000;
  derive(p);
  assert.equal(p.modules.budget.lines.find((l: any) => l.cat === cat).real, 12_000);
});

test("une opération interdite ne passe pas la validation", () => {
  assert.equal(S.PatchOpSchema.safeParse({ op: "scalePrices", factor: 99 }).success, false);
  assert.equal(S.PatchOpSchema.safeParse({ op: "scalePrices", factor: 1.3 }).success, true);
});

test("les studios marque et beauté produisent leurs propres modules", async () => {
  const brand = await createProject("u1", "je veux créer une marque de bijoux inspirée des fleurs, couleurs sauge");
  assert.equal(brand.studio, "brand");
  assert.ok(brand.modules.names.names.length === 3);
  const beauty = await createProject("u1", "ma peau est mixte à grasse, je veux une routine simple et un maquillage naturel");
  assert.equal(beauty.studio, "beauty");
  assert.ok(beauty.modules.routine.matin.length >= 3);
});
