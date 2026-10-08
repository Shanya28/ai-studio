import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { toJsonSchema, forGemini, textCost } from "../src/ai/client.js";
import { mockGenerate } from "../src/ai/mock.js";
import * as S from "../src/ai/schemas.js";
import { createProject, ask, applyOps, derive, regenerate } from "../src/ai/orchestrator.js";
import { generateImage, parseImageResponse, imagePlan, nailPrompt, imageCost } from "../src/ai/images.js";
import { onUsage, type UsageRow } from "../src/ai/client.js";
import { memoryStore } from "../src/store/memory.js";
import { BEAUTY_CATALOG } from "../src/domain/beautyCatalogData.js";
import { BEAUTY_ADVICE } from "../src/domain/beautyAdviceData.js";

const FIXTURE_IDS = ["fixture-1", "fixture-2", "fixture-3"];
const FIXTURE_BOUNDS = { matin: { min: 3, max: 6 }, soir: { min: 3, max: 6 } };
const FIXTURE_HAIR_BOUNDS = { daily: { min: 1, max: 3 }, weekly: { min: 2, max: 4 }, washDay: { min: 3, max: 6 } };
const FIXTURE_SIMPLE_BOUNDS = { daily: { min: 1, max: 3 }, weekly: { min: 1, max: 3 } };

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
    ["profile", S.buildProfileSchema({})], ["routine", S.buildRoutineSchema(FIXTURE_IDS, FIXTURE_BOUNDS)], ["looks", S.LooksSchema],
    ["shopping", S.buildBeautyShoppingSchema(FIXTURE_IDS)], ["getready", S.buildGetReadySchema(FIXTURE_IDS)],
    ["hairCare", S.buildHairCareSchema(FIXTURE_IDS, FIXTURE_HAIR_BOUNDS)],
    ["lipsCare", S.buildLipsCareSchema(FIXTURE_IDS, FIXTURE_SIMPLE_BOUNDS)],
    ["oralCare", S.buildOralCareSchema(FIXTURE_IDS, FIXTURE_BOUNDS)],
    ["bodyCare", S.buildBodyCareSchema(FIXTURE_IDS, FIXTURE_IDS, FIXTURE_SIMPLE_BOUNDS)],
    ["selfCare", S.buildSelfCareSchema(FIXTURE_IDS)],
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

test("le studio brand classe correctement une marque de nourriture ou de chaussures, même avec fautes", async () => {
  const pFood = await createProject("u-food", "une maraque de nourriure à Cotonou");
  assert.equal(pFood.studio, "brand");
  assert.equal(pFood.type, "food");
  assert.ok(pFood.modules.products.products.some((pr: any) => /cake|douceur|box|gourmand|dégustation|cookie/i.test(pr.name)));

  const pShoes = await createProject("u-shoes", "une marque de chaussures féminines et sandales");
  assert.equal(pShoes.studio, "brand");
  assert.equal(pShoes.type, "mode");
  assert.ok(pShoes.modules.products.products.some((pr: any) => /sandale|mule|robe|chaussure/i.test(pr.name)));
});

test("une marque de popcorn au poulet a une cible adaptée (gourmands/snack) et intègre le styleDNA sans stéréotype", async () => {
  const p = await createProject("u-popcorn", "Je lance une marque de popcorn au poulet à Cotonou", { styleDNA: "Ludique" });
  assert.equal(p.studio, "brand");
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
  // Sans clé Gemini, chaque photo prévue existe à null : l'interface affiche
  // « Photo non générée » et un bouton Régénérer, jamais un dessin de remplacement.
  assert.deepEqual(p.modules.images, { mood0: null, mood1: null, mood2: null, mood3: null, invitation: null });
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

test("le schéma envoyé à Gemini ne garde que les mots-clés qu'il accepte, Zod garde le reste", () => {
  const js = forGemini(toJsonSchema(S.ThemeSchema));
  assert.equal(js.properties.concept.minLength, undefined);
  assert.equal(js.properties.concept.maxLength, undefined);
  assert.equal(js.properties.concept.type, "string");
  const lit = forGemini(toJsonSchema(z.object({ op: z.literal("setPalette") })));
  assert.deepEqual(lit.properties.op, { enum: ["setPalette"], type: "string" });
  // Le schéma d'origine n'est pas modifié : la validation Zod garde ses longueurs.
  assert.equal(toJsonSchema(S.ThemeSchema).properties.concept.minLength, 40);
});

test("coût texte : tarif de lancement de Gemini 3.8 Flash jusqu'au 31 décembre 2026, doublé ensuite", () => {
  const before = textCost("gemini-3.8-flash", 1_000_000, 1_000_000, new Date("2026-12-31T12:00:00Z"));
  const after = textCost("gemini-3.8-flash", 1_000_000, 1_000_000, new Date("2027-01-01T00:00:00Z"));
  assert.equal(before, 4.5);
  assert.equal(after, 9);
});

test("coût image : prix à la taille, 512 moins cher que 1K", () => {
  assert.equal(imageCost("gemini-3.1-flash-image", "square"), 0.045);
  assert.equal(imageCost("gemini-3.1-flash-image", "portrait"), 0.045);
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
  const event = await createProject("u-img", "anniversaire 20 personnes budget 120 000 FCFA, couleurs sauge");
  const plan = imagePlan(event);
  assert.deepEqual(plan.map((i) => i.key), ["mood0", "mood1", "mood2", "mood3", "invitation"]);
  assert.equal(plan[0]!.size, "large", "la première vignette du moodboard est l'image mise en avant");
  assert.equal(plan[4]!.size, "portrait", "le fond d'invitation est vertical");
  assert.match(plan[0]!.prompt, /vert sauge/, "la clé de palette est traduite en couleurs");
  assert.doesNotMatch(plan[0]!.prompt, /sauge(?! )/, "jamais la clé brute");

  const brand = await createProject("u-img", "une marque de bijoux, couleurs lavande");
  const packaging = imagePlan(brand).find((i) => i.key === "packaging")!;
  assert.match(packaging.prompt, /boîte/i, "les noms d'articles y sont");
  assert.doesNotMatch(packaging.prompt, /monogramme|manuscrit|brodé/i, "leurs détails (qui réclament du lettrage) jamais");
  assert.doesNotMatch(packaging.prompt, /\bsans\b/, "formulé positivement, consigne la plus sûre pour un modèle d'image");

  // Un module absent ne produit aucune photo, et un projet sans module looks (focus peau) n'en a pas.
  delete brand.modules.social;
  assert.ok(!imagePlan(brand).some((i) => i.key === "social"));
  const beauty = await createProject("u-img", "ma peau est mixte, une routine simple");
  assert.deepEqual(imagePlan(beauty), []);
  assert.deepEqual(beauty.modules.images, {});
});

test("l'envie de nail art de l'utilisatrice devient le premier concept, et la photo suit ses ongles à elle", async () => {
  const p = await createProject("u-nails", "un nail art pour un mariage, budget 15 000 FCFA",
    { studio: "beauty", beautyFocus: ["ongles"], onglesEnvie: "  style soleil,  doré et lumineux ", onglesForme: "amande" } as any);
  assert.equal(p.onglesEnvie, "style soleil, doré et lumineux", "espaces normalisés, jamais la chaîne brute");
  assert.equal(p.onglesForme, "amande");
  const first = p.modules.looks.nails[0];
  assert.match(first.name, /soleil/i, "le premier concept reprend ses mots");
  assert.ok(typeof first.desc === "string" && first.desc.length > 20, "une vraie description, pas un motif de catalogue");
  assert.equal(first.style, undefined, "plus d'enum de motifs");
  const plan = imagePlan(p);
  assert.deepEqual(plan.map((i) => i.key), ["nail0", "nail1", "look"]);
  assert.match(plan[0]!.prompt, /soleil/i, "la photo est faite depuis la description, donc depuis l'envie");
  assert.match(plan[0]!.prompt, /en amande/, "la forme de SES ongles, pas une forme par défaut");
  assert.doesNotMatch(plan[0]!.prompt, /\bsans\b/, "formulé positivement");

  // Sans envie ni forme : des propositions quand même, et une forme neutre.
  const free = await createProject("u-nails", "un nail art discret pour le bureau", { studio: "beauty", beautyFocus: ["ongles"] } as any);
  assert.equal(free.onglesEnvie, null);
  assert.equal(free.onglesForme, null);
  assert.ok(free.modules.looks.nails.length >= 3);
  assert.match(imagePlan(free)[0]!.prompt, /ongles soignés/);

  // Une forme hors liste (client modifié) ne traverse jamais jusqu'au prompt.
  const bad = await createProject("u-nails", "un nail art", { studio: "beauty", beautyFocus: ["ongles"], onglesForme: "griffes<script>" } as any);
  assert.equal(bad.onglesForme, null);

  // Les anciens projets (motif fermé, pas de description) gardent une photo cohérente.
  assert.match(nailPrompt({ style: "french", name: "French rosée" }, "sauge"), /french manucure fine/);
  assert.match(nailPrompt({ style: "french", name: "French rosée" }, "sauge", "longs"), /ongles longs/);
});

/** PNG minimal (signature + IHDR), le seul format que le validateur lit vraiment : assez pour
    traverser parsePhoto, sans dépendre d'un fichier d'exemple. Voir imageInput.test.ts. */
function photoUri(width = 400, height = 400): string {
  const b = Buffer.alloc(24);
  b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii"); b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  return `data:image/png;base64,${b.toString("base64")}`;
}

test("la photo de la main de l'utilisatrice devient l'image d'entrée des seules photos d'ongles", async () => {
  const photo = photoUri();
  const p = await createProject("u-nails", "un nail art doré pour un mariage",
    { studio: "beauty", beautyFocus: ["ongles"], onglesForme: "amande", onglesPhoto: photo } as any);
  assert.equal(p.onglesPhoto, photo);

  const plan = imagePlan(p);
  const byKey = Object.fromEntries(plan.map((i) => [i.key, i]));
  assert.equal(byKey.nail0!.reference, photo);
  assert.equal(byKey.nail1!.reference, photo);
  assert.equal(byKey.look!.reference, undefined, "le portrait maquillage n'est pas peint sur sa main");
  assert.match(byKey.nail0!.prompt, /Repeins les ongles de cette main/, "une consigne de retouche, pas une scène à composer");
  assert.doesNotMatch(byKey.nail0!.prompt, /Gros plan de mains/, "sinon le modèle invente d'autres mains");
  assert.match(byKey.nail0!.prompt, /en amande/, "la forme voulue reste demandée");

  // Sans photo : le plan est exactement celui d'avant, aucune image d'entrée.
  const sans = await createProject("u-nails", "un nail art doré pour un mariage",
    { studio: "beauty", beautyFocus: ["ongles"], onglesForme: "amande" } as any);
  assert.equal(sans.onglesPhoto, null);
  assert.ok(imagePlan(sans).every((i) => i.reference === undefined));
  assert.match(imagePlan(sans)[0]!.prompt, /Gros plan de mains/);

  // Une photo hors clous (trop grande) n'atteint jamais le fournisseur d'images et ne fait
  // pas échouer la création : le projet existe, ses photos d'ongles sont simplement génériques.
  const trop = await createProject("u-nails", "un nail art doré",
    { studio: "beauty", beautyFocus: ["ongles"], onglesPhoto: photoUri(1200, 1600) } as any);
  assert.equal(trop.onglesPhoto, null);
  assert.ok(imagePlan(trop).every((i) => i.reference === undefined));
});

test("régénérer un module texte refait seulement les photos qui en dépendent, image:<clé> une seule", async () => {
  const p = await createProject("u-img", "anniversaire 20 personnes budget 120 000 FCFA");
  p.modules.images.mood1 = { url: "data:image/jpeg;base64,ancienne" };
  p.modules.images.invitation = { url: "data:image/jpeg;base64,invitation" };
  await regenerate(p, "mood");
  assert.equal(p.modules.images.mood1, null, "le moodboard dépend du module mood : refait (null sans clé Gemini)");
  assert.deepEqual(p.modules.images.invitation, { url: "data:image/jpeg;base64,invitation" }, "l'invitation ne dépend pas de mood : gardée");
  p.modules.images.invitation = { url: "data:image/jpeg;base64,invitation" };
  await regenerate(p, "image:mood2");
  assert.deepEqual(p.modules.images.invitation, { url: "data:image/jpeg;base64,invitation" });
  await assert.rejects(regenerate(p, "image:inconnue"), /Aucune photo/);
  // Changer de palette invalide toutes les photos : elles sont générées dans ses couleurs.
  await applyOps(p, [{ op: "setPalette", value: "lavande" }]);
  assert.equal(p.modules.images.invitation, null);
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
  assert.deepEqual(brand.modules.images, { packaging: null, product: null, social: null, brand: null });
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

test("le temps disponible borne réellement le nombre d'étapes de la routine", async () => {
  const p = await createProject("u1", "peau mixte, routine simple", { tempsMatin: "5", tempsSoir: "5" });
  assert.ok(p.modules.routine.matin.length >= 2 && p.modules.routine.matin.length <= 3, `matin: ${p.modules.routine.matin.length}`);
  assert.ok(p.modules.routine.soir.length >= 2 && p.modules.routine.soir.length <= 3, `soir: ${p.modules.routine.soir.length}`);
});

test("le module hair care a du contenu réel et sourcé", async () => {
  const p = await createProject("u1", "peau mixte, cheveux bouclés, routine simple", { beautyFocus: ["peau", "cheveux"] });
  assert.equal(p.studio, "beauty");
  assert.ok(p.modules.hairCare.daily.length > 0);
  assert.ok(p.modules.hairCare.weekly.length > 0);
  assert.ok(p.modules.hairCare.washDay.length > 0);
  const hairAdviceIds = new Set(BEAUTY_ADVICE.filter((a) => a.topic === "cheveux").map((a) => a.id));
  const allAdvices = [...p.modules.hairCare.daily, ...p.modules.hairCare.weekly, ...p.modules.hairCare.washDay].flatMap((s: any) => s.advices);
  for (const a of allAdvices) assert.ok(hairAdviceIds.has(a.id), `${a.id} doit être un conseil cheveux réel`);
});

test("peau inconnue : le modèle déduit une valeur valide plutôt qu'un champ vide", async () => {
  const p = await createProject("u1", "j'ai des rougeurs et ma peau tiraille souvent, je veux une routine douce");
  const validSkin = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];
  assert.ok(validSkin.includes(p.modules.profile.peau));
});

test("peau choisie explicitement gagne contre un texte contradictoire", async () => {
  const p = await createProject("u1", "ma peau est grasse et brille beaucoup toute la journée", { peauChoisie: "Sèche" });
  assert.equal(p.modules.profile.peau, "Sèche", "le littéral forcé par le schéma l'emporte toujours sur le texte libre");
});

test("des objectifs cochés explicitement remplacent ceux du modèle, sans nouvel appel", async () => {
  const p = await createProject("u1", "peau mixte, routine simple", { objectifsChoisis: ["Hydrater en profondeur", "Routine simple"] });
  assert.deepEqual(p.modules.profile.objectifs, ["Hydrater en profondeur", "Routine simple"]);
});

test("\"tu décides pour moi\" ne casse rien", async () => {
  const p = await createProject("u1", "je veux une routine, pas d'idée précise", { beautyDelegated: ["peauChoisie", "cheveuxType"] });
  assert.equal(p.studio, "beauty");
  assert.equal(p.failed.length, 0);
});

test("le focus choisi détermine exactement les modules générés, pas les dix systématiquement", async () => {
  const p = await createProject("u1", "je ne veux que prendre soin de mes lèvres", { studio: "beauty", beautyFocus: ["levres"] });
  assert.equal(p.studio, "beauty");
  assert.ok(p.modules.lipsCare, "lipsCare doit être généré");
  assert.equal(p.modules.routine, undefined, "routine ne doit pas être généré hors focus");
  assert.equal(p.modules.hairCare, undefined, "hairCare ne doit pas être généré hors focus");
  assert.equal(p.modules.oralCare, undefined, "oralCare ne doit pas être généré hors focus");
  assert.equal(p.modules.bodyCare, undefined, "bodyCare ne doit pas être généré hors focus");
  assert.ok(p.modules.shopping, "shopping reste généré même avec un focus étroit");
});

test("\"Every Day\"/\"This Week\" sont calculés par le serveur, jamais par le modèle", async () => {
  const p = await createProject("u1", "peau mixte, cheveux bouclés, routine simple", { beautyFocus: ["peau", "cheveux"] });
  assert.ok(p.modules.everyDay.matin.length > 0);
  assert.ok(p.modules.everyDay.matin.every((t: any) => typeof t.minutes === "number" && t.minutes > 0));
  assert.equal(p.modules.thisWeek.length, 7);
  const samedi = p.modules.thisWeek.find((d: any) => d.day === "Samedi");
  assert.ok(samedi.tasks.length > 0, "le wash day cheveux doit apparaître le samedi");
});

test("un lien vidéo affiché appartient toujours à la base curée, jamais un id inventé", async () => {
  const p = await createProject("u1", "cheveux bouclés, je veux un plan simple", { beautyFocus: ["cheveux"], tempsCheveux: "15-30-semaine" });
  const allAdvices = [...p.modules.hairCare.daily, ...p.modules.hairCare.weekly, ...p.modules.hairCare.washDay].flatMap((s: any) => s.advices);
  const withVideo = allAdvices.filter((a: any) => a.videoUrl);
  const realVideoUrls = new Set(BEAUTY_ADVICE.filter((a) => a.videoUrl).map((a) => a.videoUrl));
  for (const a of withVideo) assert.ok(realVideoUrls.has(a.videoUrl), `${a.videoUrl} doit être une vraie vidéo de la base curée`);
});
