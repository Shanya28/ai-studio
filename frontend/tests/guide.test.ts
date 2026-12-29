import { test } from "node:test";
import assert from "node:assert/strict";
import { stepsOf, partsOf } from "../src/lib/guide.js";
import type { Project } from "../src/types.js";

function fakeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "p1", studio: "event", type: "birthday", title: "Mes 20 ans", palette: "rose-or", vibe: "Élégant",
    currency: "XOF", guests: 15, budget: 150000, date: null, time: null, place: null, link: null,
    modules: {}, failed: [], checked: {}, checkTotal: 0, progress: 0, guestList: [], notes: [],
    styleDNA: null, beautyFocus: ["peau"], history: [], createdAt: "2026-12-07T00:00:00.000Z", updatedAt: "2026-12-07T00:00:00.000Z",
    ...overrides,
  };
}

test("Marque : sept étapes en trois parties, dans l'ordre", () => {
  const parts = partsOf(stepsOf(fakeProject({ studio: "brand" })));
  assert.deepEqual(parts.map((p) => [p.name, p.first, p.count]), [["Ton identité", 0, 4], ["Vendre", 4, 2], ["Lancer", 6, 1]]);
});

test("Cérémonie : les onglets sont rangés partie par partie, chaque partie d'un seul tenant", () => {
  const steps = stepsOf(fakeProject({ type: "mariage", ceremony: { type: "mariage" } as Project["ceremony"] }));
  assert.deepEqual(steps.map((s) => s.tab), ["vision", "temps", "logistique", "pagne", "cotisations", "roles", "invitees"]);
  assert.deepEqual(partsOf(steps).map((p) => p.name), ["Le programme", "Le budget", "Tes proches"]);
});

test("Beauté : le planning reste la dernière étape ; un seul focus de soin garde ses parties", () => {
  const steps = stepsOf(fakeProject({ studio: "beauty", modules: { routine: {}, planning: {}, looks: {}, shopping: {} } as Project["modules"] }));
  assert.equal(steps[steps.length - 1]!.tab, "planning");
  assert.deepEqual(partsOf(steps).map((p) => p.name), ["Tes soins", "Ton style", "Ton planning"]);
});

test("Parcours courts (Événement, Finances, Candidature) : pas de parties, « Étape 2 sur 4 » reste", () => {
  assert.deepEqual(partsOf(stepsOf(fakeProject())), []);
  assert.deepEqual(partsOf(stepsOf(fakeProject({ studio: "money", type: "budget" }))), []);
  assert.deepEqual(partsOf(stepsOf(fakeProject({ studio: "tech", type: "candidature" }))), []);
});
