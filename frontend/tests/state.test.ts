import { test } from "node:test";
import assert from "node:assert/strict";
import { state, esc, relativeTime, progress, subtitleOf, resetDraft, applyPrefs } from "../src/state.js";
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

test("subtitleOf() : ce qu'elle vend, le nombre de pièces, le slogan", () => {
  assert.equal(subtitleOf(fakeProject()), "Bijoux · 0 pièce");
  const p = fakeProject({ modules: { products: { products: [{ name: "Collier", price: 8000 }, { name: "Bague", price: 5000 }] }, names: { taglines: ["Brille à ta façon"] } } });
  assert.equal(subtitleOf(p), "Bijoux · 2 pièces · Brille à ta façon");
});

test("resetDraft() ignore les réglages des anciens studios, applyPrefs() garde l'idée tapée", () => {
  state.user = { id: "u1", email: "a@b.co", name: "Awa", prefs: { palette: "inconnue", vibe: "Festif", beautySkin: "Sèche", guests: 40 } };
  state.draft.text = "une marque de bijoux";
  applyPrefs();
  assert.equal(state.draft.text, "une marque de bijoux");
  assert.equal(state.draft.palette, "rose-or");
  assert.equal(state.draft.vibe, "Festif");
  assert.ok(!("beautySkin" in state.draft) && !("guests" in state.draft));
  resetDraft();
  assert.equal(state.draft.text, "");
});

test("buildWhatsAppMessage() : le slogan et le lien de la boutique, jamais le positionnement", async () => {
  (globalThis as any).location ??= { origin: "https://exemple.test", pathname: "/" };
  const { buildWhatsAppMessage } = await import("../src/lib/shareHub.js");
  const msg = buildWhatsAppMessage(fakeProject({ link: "i/lunora-abc", modules: { names: { taglines: ["Brille à ta façon"] }, strategy: { positionnement: "Réflexion interne" } } }));
  assert.match(msg, /Lunora/);
  assert.match(msg, /https:\/\/exemple\.test\/b\/lunora-abc$/);
  assert.doesNotMatch(msg, /Réflexion interne/);
});
