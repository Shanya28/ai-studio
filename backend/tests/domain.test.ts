import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBudget, budgetTotals, formatMoney, perHead, tierOf } from "../src/domain/money.js";
import { buildShopping, buildSchedule } from "../src/domain/quantities.js";
import { progress, slugify } from "../src/domain/progress.js";

test("les parts sont normalisées et la somme tombe juste au franc près", () => {
  const lines = buildBudget(150_000, [
    { cat: "Décoration", share: 0.3, why: "" },
    { cat: "Nourriture", share: 0.5, why: "" },
    { cat: "Imprévu", share: 0.4, why: "" },
  ]);
  assert.equal(lines.reduce((s, l) => s + l.est, 0), 150_000);
  assert.ok(lines.every((l) => l.est > 0));
});

test("un budget déséquilibré proposé par le modèle reste utilisable", () => {
  const lines = buildBudget(100_000, [
    { cat: "A", share: 0.01, why: "" }, { cat: "B", share: 0.02, why: "" },
    { cat: "C", share: 0.03, why: "" }, { cat: "D", share: 0.01, why: "" },
  ]);
  assert.equal(lines.reduce((s, l) => s + l.est, 0), 100_000);
});

test("les totaux dépensé et restant suivent les saisies", () => {
  const lines = buildBudget(50_000, [
    { cat: "A", share: 0.5, why: "" }, { cat: "B", share: 0.5, why: "" },
  ]);
  lines[0]!.real = 20_000;
  const t = budgetTotals(lines, 50_000);
  assert.equal(t.spent, 20_000);
  assert.equal(t.remaining, 30_000);
});

test("les quantités se recalculent sur le nombre d'invitées", () => {
  const groups = [{ group: "Table", items: [
    { label: "assiettes", perGuest: 1, fixed: null },
    { label: "verres", perGuest: 1.2, fixed: null },
    { label: "nappe", perGuest: null, fixed: 2 },
  ] }];
  const a = buildShopping(groups, 15);
  const b = buildShopping(groups, 25);
  assert.equal(a[0]!.items[1]!.qty, 18);
  assert.equal(b[0]!.items[1]!.qty, 30);
  assert.equal(b[0]!.items[2]!.qty, 2);
});

test("le planning se décale quand l'heure de début change", () => {
  const steps = [{ offsetMin: 0, label: "Arrivée" }, { offsetMin: 195, label: "Gâteau" }];
  assert.deepEqual(buildSchedule("18:00", steps).map((s) => s.time), ["18:00", "21:15"]);
  assert.deepEqual(buildSchedule("20:30", steps).map((s) => s.time), ["20:30", "23:45"]);
});

test("la progression reste entre 30 et 99", () => {
  assert.equal(progress({}, 20), 30);
  assert.equal(progress(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i, true])), 20, true), 99);
});

test("le lien public est lisible et sans accent", () => {
  assert.equal(slugify("Mes 20 ans 🎂 à Cotonou"), "mes-20-ans-a-cotonou");
});

test("les montants s'affichent en FCFA", () => {
  assert.match(formatMoney(150_000), /FCFA/);
  assert.equal(tierOf(perHead(150_000, 15)), "équilibré");
});

test("carte et logo à la demande : date écrite par le serveur, jamais générés à la création", async () => {
  const { frDateLine, onDemandPlan, imagePlan } = await import("../src/ai/images.js");
  assert.equal(frDateLine("2026-12-13", "19:00"), "dimanche 13 décembre 2026 · 19 h");
  assert.equal(frDateLine("2027-02-20", "09:30"), "samedi 20 février 2027 · 9 h 30");
  assert.equal(frDateLine(null, null), "");
  const brand: any = { studio: "brand", title: "Peau de Lune", palette: "rose-or", type: null, modules: { visual: { logo: "monogramme", direction: "Doux et lumineux.", typo: ["Fraunces", "Inter"] } } };
  const [logo] = onDemandPlan(brand);
  assert.equal(logo!.key, "logo");
  assert.match(logo!.prompt, /« Peau de Lune », orthographié exactement ainsi/);
  assert.ok(!imagePlan(brand).some((i: any) => i.key === "logo"), "pas dans le plan de création");
  const event: any = { studio: "event", title: "Les 25 ans d'Awa", palette: "rose-or", date: "2026-12-13", time: "19:00", place: "Fidjrossè, Cotonou",
    modules: { theme: { concept: "Une soirée dorée." }, invitation: { line1: "Tu es invitée", line5: "Tenue chic" } } };
  const [carte] = onDemandPlan(event);
  assert.equal(carte!.key, "carte");
  assert.match(carte!.prompt, /« Tu es invitée », puis « Les 25 ans d'Awa », puis « dimanche 13 décembre 2026 · 19 h », puis « Fidjrossè, Cotonou », puis « Tenue chic »/);
});
