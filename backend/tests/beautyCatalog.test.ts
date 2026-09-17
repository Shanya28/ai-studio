import { test } from "node:test";
import assert from "node:assert/strict";
import { filterBeautyCatalog, resolveBeautyShopping } from "../src/domain/beautyCatalog.js";
import { filterBeautyAdvice, resolveAdviceIds } from "../src/domain/beautyAdvice.js";
import { BEAUTY_CATALOG } from "../src/domain/beautyCatalogData.js";
import { BEAUTY_ADVICE } from "../src/domain/beautyAdviceData.js";

const SKIN_TYPES = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];

test("le catalogue filtré n'est jamais vide, quel que soit le type de peau", () => {
  for (const peau of SKIN_TYPES) {
    const items = filterBeautyCatalog({ peau, budget: 30_000 });
    assert.ok(items.length > 0, `aucun candidat pour ${peau}`);
  }
});

test("un budget très serré combiné à une peau rare n'assèche pas le catalogue", () => {
  const items = filterBeautyCatalog({ peau: "Sensible", budget: 3_000 });
  assert.ok(items.length >= 6, "le repli doit élargir plutôt que renvoyer presque rien");
});

test("le catalogue filtré garde toujours au moins un article cheveux, quel que soit le profil", () => {
  for (const peau of SKIN_TYPES) {
    const items = filterBeautyCatalog({ peau, budget: 3_000 });
    assert.ok(items.some((i) => i.category === "cheveux"), `aucun article cheveux pour peau=${peau}, budget serré`);
  }
  const largeBudget = filterBeautyCatalog({ peau: "Mixte", budget: 100_000 });
  assert.ok(largeBudget.some((i) => i.category === "cheveux"), "le module hair care doit pouvoir recommander un vrai produit même quand le reste du catalogue déborde");
});

test("resolveBeautyShopping additionne les vrais prix milieu de fourchette et ignore un id inconnu", () => {
  const catalog = [
    { id: "a", brand: "Marque A", product: "Produit A", category: "hydratant" as const, origin: "cotonou" as const, whereToFind: "test", priceMinFcfa: 1000, priceMaxFcfa: 2000, skinTypes: [], tags: [] },
    { id: "b", brand: "Marque B", product: "Produit B", category: "nettoyant" as const, origin: "cotonou" as const, whereToFind: "test", priceMinFcfa: 4000, priceMaxFcfa: 6000, skinTypes: [], tags: [] },
  ];
  const resolved = resolveBeautyShopping([{ group: "Soin", itemIds: ["a", "b", "id-inconnu"] }], catalog);
  assert.equal(resolved.groups[0]!.items.length, 2, "l'id inconnu est ignoré, pas une exception");
  assert.equal(resolved.total, 1500 + 5000);
});

test("filterBeautyAdvice n'est jamais vide et priorise les objectifs anti-tache", () => {
  const items = filterBeautyAdvice({ peau: "Mixte", objectifs: ["Uniformiser le teint"] });
  assert.ok(items.length > 0);
  assert.ok(items.some((a) => a.topic === "tache"));
});

test("filterBeautyAdvice filtré par sujet ne renvoie que ce sujet, jamais vide", () => {
  const items = filterBeautyAdvice({ peau: "Mixte", objectifs: [] }, { topics: ["cheveux"] });
  assert.ok(items.length > 0, "aucun conseil cheveux disponible");
  assert.ok(items.every((a) => a.topic === "cheveux"));
});

test("resolveAdviceIds ignore un id inconnu sans lever d'exception", () => {
  const advice = [{ id: "x", text: "t", source: { name: "n", url: "https://exemple.test", credential: "c" }, topic: "hydratation" as const, skinTypes: [], routineStep: null }];
  const resolved = resolveAdviceIds(["x", "inconnu"], advice);
  assert.equal(resolved.length, 1);
});

test("qualité des données réelles : catalogue", () => {
  const ids = new Set<string>();
  for (const item of BEAUTY_CATALOG) {
    assert.ok(!ids.has(item.id), `id dupliqué : ${item.id}`);
    ids.add(item.id);
    assert.ok(item.priceMinFcfa > 0 && item.priceMinFcfa <= item.priceMaxFcfa, `fourchette de prix invalide pour ${item.id}`);
    assert.ok(item.whereToFind.length > 0, `whereToFind vide pour ${item.id}`);
    assert.ok(item.brand.length > 0 && item.product.length > 0, `marque ou produit vide pour ${item.id}`);
    if (item.url !== undefined) assert.ok(item.url.startsWith("http"), `URL de fiche produit invalide pour ${item.id}`);
  }
  assert.ok(BEAUTY_CATALOG.length >= 20, "catalogue trop petit pour un MVP crédible");
});

test("qualité des données réelles : conseils", () => {
  const ids = new Set<string>();
  for (const a of BEAUTY_ADVICE) {
    assert.ok(!ids.has(a.id), `id dupliqué : ${a.id}`);
    ids.add(a.id);
    assert.ok(a.text.length > 0 && a.text.length <= 320, `texte hors gabarit pour ${a.id}`);
    assert.ok(a.source.url.startsWith("http"), `URL de source invalide pour ${a.id}`);
    assert.ok(a.source.name.length > 0, `nom de source vide pour ${a.id}`);
  }
  assert.ok(BEAUTY_ADVICE.length >= 15, "base de conseils trop petite pour un MVP crédible");
});
