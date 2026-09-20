import { test } from "node:test";
import assert from "node:assert/strict";
import { esc, relativeTime, progress, studioOf, subtitleOf } from "../src/state.js";
import type { Project } from "../src/types.js";

function fakeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "p1", studio: "event", type: "birthday", title: "Mes 20 ans", palette: "rose-or", vibe: "Élégant",
    currency: "XOF", guests: 15, budget: 150000, date: null, time: null, place: null, link: null,
    modules: {}, failed: [], checked: {}, checkTotal: 0, progress: 42, guestList: [], notes: [],
    styleDNA: null, beautyFocus: ["peau"], history: [], createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("esc() échappe les caractères qui casseraient du HTML, rien de plus", () => {
  assert.equal(esc('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  assert.equal(esc("Mes 20 ans"), "Mes 20 ans");
  assert.equal(esc(42), "42");
});

test("relativeTime() : jamais une horloge qui tourne, un texte recalculé à partir d'une vraie date", () => {
  const now = Date.now();
  assert.equal(relativeTime(new Date(now - 30_000).toISOString()), "à l'instant");
  assert.equal(relativeTime(new Date(now - 5 * 60_000).toISOString()), "il y a 5 min");
  assert.equal(relativeTime(new Date(now - 3 * 3600_000).toISOString()), "il y a 3h");
  assert.equal(relativeTime(new Date(now - 24 * 3600_000).toISOString()), "hier");
  assert.equal(relativeTime(new Date(now - 3 * 24 * 3600_000).toISOString()), "il y a 3j");
});

test("progress() lit directement le champ calculé côté serveur, ne recalcule rien", () => {
  assert.equal(progress(fakeProject({ progress: 73 })), 73);
});

test("studioOf() retombe sur \"event\" si le studio est absent", () => {
  assert.equal(studioOf(fakeProject({ studio: "brand" })).id, "brand");
  assert.equal(studioOf(fakeProject({ studio: undefined as any })).id, "event");
});

test("subtitleOf() (event) : compte les invitées qui ont vraiment répondu \"Vient\"", () => {
  const p = fakeProject({
    studio: "event", guests: 15, budget: 150000,
    guestList: [
      { name: "Awa", status: "Vient", via: "lien" },
      { name: "Grâce", status: "Peut-être", via: "lien" },
      { name: "Ines", status: "Vient", via: "manuel" },
    ],
  });
  const s = subtitleOf(p);
  assert.match(s, /2\/15 confirmées/);
  assert.ok(s.includes(`${new Intl.NumberFormat("fr-FR").format(150000)} FCFA`)); // espace fine insécable, pas une espace normale
});

test("subtitleOf() (beauty) : \"peau X\" n'apparaît que si peau fait partie du focus choisi", () => {
  const base = fakeProject({
    studio: "beauty", beautyFocus: ["dents"],
    modules: { profile: { style: "Soft glam", peau: "Mixte", objectifs: [] } },
  });
  assert.doesNotMatch(subtitleOf(base), /peau/);

  const withPeau = fakeProject({
    studio: "beauty", beautyFocus: ["peau"],
    modules: { profile: { style: "Soft glam", peau: "Mixte", objectifs: [] } },
  });
  assert.match(subtitleOf(withPeau), /peau mixte/);
});
