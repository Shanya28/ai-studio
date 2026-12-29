import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { toJsonSchema, forGemini, textCost } from "../src/ai/client.js";
import { mockGenerate } from "../src/ai/mock.js";
import * as S from "../src/ai/schemas.js";
import { createProject, ask, applyOps, regenerate } from "../src/ai/orchestrator.js";
import { generateImage, parseImageResponse, imagePlan, imageCost } from "../src/ai/images.js";
import { onUsage, type UsageRow } from "../src/ai/client.js";
import { memoryStore } from "../src/store/memory.js";

test("chaque schéma se convertit en JSON Schema exploitable par l'outil", () => {
  const js = toJsonSchema(S.BriefSchema);
  assert.equal(js.type, "object");
  assert.ok(js.required.includes("type"));
  assert.deepEqual(js.properties.palette.enum, ["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"]);
  assert.equal(js.properties.place.anyOf[1].type, "null");
  assert.equal(toJsonSchema(S.BrandStrategySchema).properties.positionnement.minLength, 40);
});

test("le fournisseur factice respecte tous les schémas de modules", async () => {
  const schemas: [string, z.ZodTypeAny][] = [
    ["brief", S.BriefSchema], ["strategy", S.BrandStrategySchema], ["names", S.BrandNamesSchema], ["visual", S.BrandVisualSchema],
    ["products", S.BrandProductsSchema], ["packaging", S.BrandPackagingSchema], ["social", S.BrandSocialSchema],
    ["launch", S.BrandLaunchSchema], ["assistant", S.AssistantSchema],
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
  assert.equal(S.BrandProductsSchema.safeParse({ products: [{ name: "Bougie", price: 12, note: "" }] }).success, false);
  assert.equal(S.AssistantSchema.safeParse({ reply: "ok", focus: null, ops: [{ op: "inventé", value: 1 }] }).success, false);
});

test("la lecture de la demande classe correctement une marque de nourriture ou de chaussures, même avec fautes", async () => {
  const pFood = await createProject("u-food", "une maraque de nourriure à Cotonou");
  assert.equal(pFood.type, "food");
  assert.ok(pFood.modules.products.products.some((pr: any) => /cake|douceur|box|gourmand|dégustation|cookie/i.test(pr.name)));

  const pShoes = await createProject("u-shoes", "une marque de chaussures féminines et sandales");
  assert.equal(pShoes.type, "mode");
  assert.ok(pShoes.modules.products.products.some((pr: any) => /sandale|mule|robe|chaussure/i.test(pr.name)));
});

test("une marque de popcorn au poulet a une cible adaptée (gourmands/snack) et intègre le styleDNA sans stéréotype", async () => {
  const p = await createProject("u-popcorn", "Je lance une marque de popcorn au poulet à Cotonou", { styleDNA: "Ludique" });
  assert.equal(p.type, "food");
  assert.equal(p.styleDNA, "Ludique");
  // La cible ne doit plus être codée en dur "Femmes 18 à 35 ans"
  assert.ok(!p.modules.strategy.cible.includes("Femmes 18 à 35 ans"));
  assert.ok(/street-food|snack|gourmand/i.test(p.modules.strategy.cible));
  // Le packaging doit être alimentaire
  assert.ok(p.modules.packaging.items.some((it: any) => /sachet|alimentaire|kraft/i.test(it.name + " " + it.detail)));
  // Le styleDNA Ludique est intégré dans les valeurs ou personnalité
  assert.ok(p.modules.strategy.valeurs.includes("Ludique") || p.modules.strategy.personnalite.includes("Ludique"));
});

test("une marque se crée entièrement, ses totaux et son avancement sont calculés par le serveur", async () => {
  const p = await createProject("u1", "je veux créer une marque de bijoux inspirée des fleurs, couleurs sauge");
  assert.equal(p.failed.length, 0);
  assert.equal(p.palette, "sauge");
  assert.equal(p.modules.names.names.length, 3);
  assert.equal(p.title, p.modules.names.names[0].name, "sans nom donné, le premier proposé");
  assert.equal(p.modules.productsTotal, p.modules.products.products.reduce((s: number, x: any) => s + x.price, 0));
  assert.equal(p.checkTotal, p.modules.launch.groups.reduce((n: number, g: any) => n + g.items.length, 0));
  assert.equal(p.progress, 30);
  assert.match(p.link!, /^i\//);
  // Sans clé Gemini, chaque photo prévue existe à null : l'interface affiche
  // « Photo non générée » et un bouton Régénérer, jamais un dessin de remplacement.
  assert.deepEqual(p.modules.images, { packaging: null, product: null, social: null, brand: null });
});

test("l'assistant change la palette ou les prix par des opérations, le serveur calcule", async () => {
  const p = await createProject("u1", "une marque de bijoux en perles");
  const out = await ask(p, "je préfère du bordeaux");
  assert.equal(p.palette, "bordeaux");
  assert.ok(out.reply.length > 3);
  const before = p.modules.products.products.map((x: any) => x.price);
  await ask(p, "je veux que ce soit moins cher");
  p.modules.products.products.forEach((x: any, i: number) => assert.equal(x.price, Math.round((before[i] * 0.9) / 500) * 500));
});

test("une opération interdite ne passe pas la validation", () => {
  assert.equal(S.PatchOpSchema.safeParse({ op: "scalePrices", factor: 99 }).success, false);
  assert.equal(S.PatchOpSchema.safeParse({ op: "scalePrices", factor: 1.3 }).success, true);
});

test("le schéma envoyé à Gemini ne garde que les mots-clés qu'il accepte, Zod garde le reste", () => {
  const js = forGemini(toJsonSchema(S.BrandStrategySchema));
  assert.equal(js.properties.positionnement.minLength, undefined);
  assert.equal(js.properties.positionnement.maxLength, undefined);
  assert.equal(js.properties.positionnement.type, "string");
  const lit = forGemini(toJsonSchema(z.object({ op: z.literal("setPalette") })));
  assert.deepEqual(lit.properties.op, { enum: ["setPalette"], type: "string" });
  // Le schéma d'origine n'est pas modifié : la validation Zod garde ses longueurs.
  assert.equal(toJsonSchema(S.BrandStrategySchema).properties.positionnement.minLength, 40);
});

test("coût texte : tarif de lancement de Gemini 3.8 Flash jusqu'au 31 décembre 2026, doublé ensuite", () => {
  const before = textCost("gemini-3.8-flash", 1_000_000, 1_000_000, new Date("2026-12-31T12:00:00Z"));
  const after = textCost("gemini-3.8-flash", 1_000_000, 1_000_000, new Date("2027-01-01T00:00:00Z"));
  assert.equal(before, 4.5);
  assert.equal(after, 9);
});

test("coût image : prix à la taille, 512 moins cher que 1K", () => {
  assert.equal(imageCost("gemini-3.1-flash-image", "square"), 0.045);
  assert.equal(imageCost("gemini-3.1-flash-image", "large"), 0.067);
});

test("la réponse Gemini se décode en URI data, la photo prise dans la partie inlineData", () => {
  const body = { candidates: [{ content: { parts: [{ text: "Voici la photo." }, { inlineData: { mimeType: "image/jpeg", data: "/9j/QUJD" } }] } }] };
  assert.deepEqual(parseImageResponse(body), { url: "data:image/jpeg;base64,/9j/QUJD" });
  assert.deepEqual(parseImageResponse({ candidates: [{ content: { parts: [{ inline_data: { mime_type: "image/png", data: "iVBOR" } }] } }] }), { url: "data:image/png;base64,iVBOR" });
  assert.equal(parseImageResponse({ candidates: [{ content: { parts: [{ text: "refus" }] }, finishReason: "SAFETY" }] }), null);
  assert.equal(parseImageResponse({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: "" } }] } }] }), null);
  assert.equal(parseImageResponse({}), null);
});

test("sans clé Gemini, generateImage ne fait aucun appel réseau et renvoie null", async () => {
  assert.equal(await generateImage("une photo de test"), null);
});

test("le plan d'images suit les modules présents, la palette en mots et jamais les détails du packaging", async () => {
  const brand = await createProject("u-img", "une marque de bijoux, couleurs sauge");
  const plan = imagePlan(brand);
  assert.deepEqual(plan.map((i) => i.key), ["packaging", "product", "social", "brand"]);
  const packaging = plan[0]!;
  assert.equal(packaging.size, "large", "l'image mise en avant");
  assert.match(packaging.prompt, /vert sauge/, "la clé de palette est traduite en couleurs");
  assert.match(packaging.prompt, /boîte/i, "les noms d'articles y sont");
  assert.doesNotMatch(packaging.prompt, /monogramme|manuscrit|brodé/i, "leurs détails (qui réclament du lettrage) jamais");
  assert.doesNotMatch(packaging.prompt, /\bsans\b/, "formulé positivement, consigne la plus sûre pour un modèle d'image");

  // Un module absent ne produit aucune photo.
  delete brand.modules.social;
  assert.ok(!imagePlan(brand).some((i) => i.key === "social"));
});

test("régénérer un module texte refait seulement les photos qui en dépendent, image:<clé> une seule", async () => {
  const p = await createProject("u-img", "une marque de bijoux en perles");
  const social = { url: "data:image/jpeg;base64,social" };
  p.modules.images.packaging = { url: "data:image/jpeg;base64,ancienne" };
  p.modules.images.social = social;
  await regenerate(p, "packaging");
  assert.equal(p.modules.images.packaging, null, "refait (null sans clé Gemini)");
  assert.deepEqual(p.modules.images.social, social, "ne dépend pas du packaging : gardée");
  await regenerate(p, "image:product");
  assert.deepEqual(p.modules.images.social, social);
  await assert.rejects(regenerate(p, "image:inconnue"), /Aucune photo/);
  // Changer de palette invalide toutes les photos : elles sont générées dans ses couleurs.
  await applyOps(p, [{ op: "setPalette", value: "lavande" }]);
  assert.equal(p.modules.images.social, null);
});

test("chaque appel modèle est signalé à onUsage, avec le bon userId, pour être écrit dans ai_calls", async () => {
  const rows: UsageRow[] = [];
  onUsage((row) => rows.push(row));
  try {
    await createProject("u-journalisée", "une marque de savons au karité");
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

