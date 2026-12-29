import { test } from "node:test";
import assert from "node:assert/strict";
import { STEPS, partsOf, guideIndex } from "../src/lib/guide.js";
import { ZONES } from "../src/lib/zones.js";
import { state } from "../src/state.js";
import type { Project } from "../src/types.js";

function fakeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "p1", studio: "brand", type: "bijoux", title: "Lunora", palette: "rose-or", vibe: "Élégant",
    currency: "XOF", place: null, link: null,
    modules: {}, failed: [], checked: {}, checkTotal: 0, progress: 42, notes: [],
    styleDNA: null, history: [], createdAt: "2026-12-07T00:00:00.000Z", updatedAt: "2026-12-07T00:00:00.000Z",
    ...overrides,
  };
}

test("Sept étapes en trois parties, dans l'ordre", () => {
  assert.deepEqual(partsOf(STEPS).map((p) => [p.name, p.first, p.count]), [["Ton identité", 0, 4], ["Vendre", 4, 2], ["Lancer", 6, 1]]);
});

test("Chaque étape ouvre un onglet qui existe", () => {
  for (const s of STEPS) assert.ok(ZONES.some(([id]) => id === s.tab), s.tab);
});

test("guideIndex() : un projet neuf s'ouvre sur la première étape, un projet verrouillé ou ancien jamais", () => {
  state.user = null;
  assert.equal(guideIndex(fakeProject()), 0);
  assert.equal(guideIndex(fakeProject({ createdAt: "2026-11-01T00:00:00.000Z" })), null);
  assert.equal(guideIndex(fakeProject({ access: { unlocked: false, reason: "locked", priceFcfa: 3000 } })), null);
});
