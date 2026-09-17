import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { toJsonSchema } from "../src/ai/client.js";
import { mockGenerate } from "../src/ai/mock.js";
import * as S from "../src/ai/schemas.js";
import { createProject, ask, applyOps, derive } from "../src/ai/orchestrator.js";
import { generateImage, parseImageResponse } from "../src/ai/images.js";
import { onUsage, type UsageRow } from "../src/ai/client.js";
import { memoryStore } from "../src/store/memory.js";
import { BEAUTY_CATALOG } from "../src/domain/beautyCatalogData.js";

const FIXTURE_IDS = ["fixture-1", "fixture-2", "fixture-3"];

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
    ["profile", S.BeautyProfileSchema], ["routine", S.buildRoutineSchema(FIXTURE_IDS)], ["looks", S.LooksSchema],
    ["shopping", S.buildBeautyShoppingSchema(FIXTURE_IDS)], ["getready", S.buildGetReadySchema(FIXTURE_IDS)],
  ];
  for (const [name, schema] of schemas) {
    const out = await mockGenerate(name, schema, "test");
    assert.doesNotThrow(() => schema.parse(out), `${name} invalide`);
  }
});

test("le fournisseur factice varie ses valeurs entre éléments d'un même tableau", async () => {
  // Régression : fabricate() réutilisait la même clé pour chaque champ d'un objet imbriqué,
  // donc les trois noms de marque (et leurs prix produits) sortaient identiques.
  const names = await mockGenerate("names", S.BrandNamesSchema, "marque sans texte de démonstration prévu");
  assert.equal(new Set(names.names.map((n) => n.name)).size, names.names.length, "trois noms distincts");
  const products = await mockGenerate("products", S.BrandProductsSchema, "marque sans texte de démonstration prévu");
  assert.ok(new Set(products.products.map((p) => p.price)).size > 1, "des prix qui varient");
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
  assert.equal(p.modules.moodboardImage, null, "aucun fournisseur d'images branché : le frontend retombe sur la scène SVG");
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

test("la réponse OpenAI Images se décode en URL exploitable, base64 comme URL directe", () => {
  assert.deepEqual(parseImageResponse({ data: [{ b64_json: "QUJD" }] }), { url: "data:image/png;base64,QUJD" });
  assert.deepEqual(parseImageResponse({ data: [{ url: "https://exemple.test/photo.png" }] }), { url: "https://exemple.test/photo.png" });
  assert.equal(parseImageResponse({ data: [{}] }), null);
  assert.equal(parseImageResponse({}), null);
});

test("sans OPENAI_API_KEY, generateImage ne fait aucun appel réseau et renvoie null", async () => {
  assert.equal(await generateImage("une photo de test"), null);
});

test("chaque appel modèle est signalé à onUsage, avec le bon userId, pour être écrit dans ai_calls", async () => {
  const rows: UsageRow[] = [];
  onUsage((row) => rows.push(row));
  try {
    await createProject("u-journalisée", "anniversaire 12 personnes budget 90 000 FCFA");
    assert.ok(rows.length > 0, "au moins l'appel brief() a dû être journalisé");
    assert.ok(rows.every((r) => r.userId === "u-journalisée"), "tous les appels portent l'utilisatrice qui les a déclenchés");
    assert.ok(rows.some((r) => r.module === "brief"));
  } finally {
    onUsage(() => {}); // ne pas laisser fuir ce sink vers les tests suivants
  }
});

test("le store mémoire accepte recordAiCall sans rien persister (pas de garantie entre process)", async () => {
  await assert.doesNotReject(memoryStore().recordAiCall({ module: "theme", ms: 10, inputTokens: 1, outputTokens: 1, costUsd: 0, repaired: false }));
});

test("les studios marque et beauté produisent leurs propres modules", async () => {
  const brand = await createProject("u1", "je veux créer une marque de bijoux inspirée des fleurs, couleurs sauge");
  assert.equal(brand.studio, "brand");
  assert.ok(brand.modules.names.names.length === 3);
  assert.equal(brand.modules.packagingImage, null);
  const beauty = await createProject("u1", "ma peau est mixte à grasse, je veux une routine simple et un maquillage naturel");
  assert.equal(beauty.studio, "beauty");
  assert.ok(beauty.modules.routine.matin.length >= 3);
  assert.ok(Array.isArray(beauty.modules.routine.matin[0].advices), "chaque étape porte un tableau de conseils, même vide");
  assert.equal(typeof beauty.modules.shopping.total, "number");
  const firstItem = beauty.modules.shopping.groups[0].items[0];
  assert.ok(firstItem.brand.length > 0, "un vrai nom de marque, jamais un texte de maquette générique");
  const catalogIds = new Set(BEAUTY_CATALOG.map((c) => c.id));
  for (const g of beauty.modules.shopping.groups) for (const item of g.items) assert.ok(catalogIds.has(item.id), `${item.id} doit exister dans le catalogue curé`);
});
