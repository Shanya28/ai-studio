import { env } from "../src/env.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import { getUsage, recordUsage, budgetExhausted, monthlyBudgetExhausted, userBudgetExhausted, userSpentUsd, seedUserSpend } from "../src/ai/client.js";
import { checkAndSendDueReminders, MAX_REMINDER_RECIPIENTS } from "../src/email/reminders.js";
import type { Server } from "node:http";

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const start = () => new Promise<void>((r) => { server = createApp().listen(0, r); });
const stop = () => new Promise<void>((r) => { server.close(() => r()); });
const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};
const signup = signupWith(call);
const as = (token: string) => ({
  get: (path: string) => call(path, { headers: { Authorization: `Bearer ${token}` } }),
  send: (method: string, path: string, body: unknown) =>
    call(path, { method, headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }),
});
const EVENT = { text: "anniversaire 20 personnes budget 100 000 FCFA", overrides: { studio: "event" } };

test("/ops : les opérations qui appellent Gemini passent par la limite IA, une seule régénération par lot", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "ops@example.com", password: "motdepasse1" })).body.token);
  const p = await u.send("POST", "/projects", { text: "ma peau est mixte, une routine simple" });

  const before = getUsage().filter((r) => r.module === "routine").length;
  const many = await u.send("POST", `/projects/${p.body.id}/ops`, { ops: Array(6).fill({ op: "regenerate", module: "routine" }) });
  assert.equal(many.status, 200);
  assert.equal(getUsage().filter((r) => r.module === "routine").length - before, 1, "six regenerate, un seul appel");

  // 12 par heure : la première requête ci-dessus en a déjà pris une.
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) statuses.push((await u.send("POST", `/projects/${p.body.id}/ops`, { ops: [{ op: "setPalette", value: "sauge" }] })).status);
  assert.equal(statuses.filter((s) => s === 200).length, 11);
  assert.equal(statuses.at(-1), 429);

  // Une opération sans appel au modèle reste sous la limite large.
  assert.equal((await u.send("POST", `/projects/${p.body.id}/ops`, { ops: [{ op: "trimRoutine", value: 3 }] })).status, 200);
});

test("Event gratuit : supprimer le premier ne rend pas le suivant gratuit", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "rang@example.com", password: "motdepasse1" })).body.token);
  const a = await u.send("POST", "/projects", EVENT);
  const b = await u.send("POST", "/projects", EVENT);
  assert.equal(a.body.access.unlocked, true);
  assert.equal(b.body.access.unlocked, false);
  await u.send("DELETE", `/projects/${a.body.id}`, {});
  assert.equal((await u.get(`/projects/${b.body.id}`)).body.access.unlocked, false);
  assert.equal((await u.send("POST", "/projects", EVENT)).body.access.unlocked, false);
});

test("rappels : plafonnés par rappel, une adresse servie n'est jamais renvoyée", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "rappel-plafond@example.com", password: "motdepasse1" })).body.token);
  const p = await u.send("POST", "/projects", EVENT);
  const guestList = Array.from({ length: 200 }, (_, i) => ({ name: `Invitée ${i}`, status: "Vient", via: "manuel", email: `invitee${i}@example.com` }));
  await u.send("PATCH", `/projects/${p.body.id}`, { guestList, reminderScheduledAt: new Date(Date.now() - 1000).toISOString() });

  await checkAndSendDueReminders();
  const after = await u.get(`/projects/${p.body.id}`);
  assert.equal(after.body.reminderDelivered.length, MAX_REMINDER_RECIPIENTS);
  assert.ok(after.body.reminderSentAt);
});

test("PATCH : l'invitation n'accepte que ses deux textes, les cases cochées sont plafonnées", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "gonfle@example.com", password: "motdepasse1" })).body.token);
  const p = await u.send("POST", "/projects", EVENT);

  const inv = await u.send("PATCH", `/projects/${p.body.id}`, { invitation: { line1: "Samedi", n_importe_quoi: "x".repeat(100) } });
  assert.equal(inv.body.modules.invitation.line1, "Samedi");
  assert.equal(inv.body.modules.invitation.n_importe_quoi, undefined);

  const checked = Object.fromEntries(Array.from({ length: 2001 }, (_, i) => [`case-${i}`, true]));
  assert.equal((await u.send("PATCH", `/projects/${p.body.id}`, { checked })).status, 400);
  assert.equal(Object.keys((await u.get(`/projects/${p.body.id}`)).body.checked).length, 0, "rien n'a été écrit");
});

test("historique sans photos, lien public long et non devinable", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "histo@example.com", password: "motdepasse1" })).body.token);
  const p = await u.send("POST", "/projects", EVENT);
  assert.match(p.body.link, /-[0-9a-f]{10}$/);

  const after = await u.send("POST", `/projects/${p.body.id}/ops`, { ops: [{ op: "setGuests", value: 30 }] });
  assert.equal(after.body.history[0].snapshot.modules.images, undefined);
});

test("coupe-circuit : au-delà du budget du jour, plus d'appel au modèle", () => {
  assert.equal(budgetExhausted(10), false);
  recordUsage({ module: "test", ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 12, repaired: false });
  assert.equal(budgetExhausted(10), true);
  assert.equal(budgetExhausted(0), false, "0 = sans plafond");
  // Le plafond du mois compte la même dépense, et coupe même sans plafond du jour.
  assert.equal(monthlyBudgetExhausted(20), false);
  assert.equal(monthlyBudgetExhausted(10), true);
  assert.equal(monthlyBudgetExhausted(0), false);
});

test("enveloppe par compte : une seule personne arrêtée, les autres continuent", () => {
  recordUsage({ module: "test", ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 0.6, repaired: false, userId: "b1" });
  recordUsage({ module: "test", ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 0.1, repaired: false, userId: "b2" });
  assert.equal(userBudgetExhausted("b1", 0.5), true);
  assert.equal(userBudgetExhausted("b2", 0.5), false);
  assert.equal(userBudgetExhausted("b1", 0), false, "0 = pas d'enveloppe");
  assert.equal(userBudgetExhausted(undefined, 0.5), false, "appel sans compte (photos fixes) : jamais bloqué par ce plafond");
});

test("enveloppe par compte : comptée depuis sa date de début, pas avant", () => {
  const before = env.aiUserBudgetSince;
  env.aiUserBudgetSince = "2999-01-01"; // période pas encore commencée : rien ne compte
  recordUsage({ module: "test", ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 5, repaired: false, userId: "tard" });
  assert.equal(userSpentUsd("tard"), 0);
  // Nouvelle période relue en base : le compteur est remplacé, pas additionné.
  env.aiUserBudgetSince = "2026-01-01";
  seedUserSpend({ tard: 0.4 });
  assert.equal(userSpentUsd("tard"), 0.4);
  recordUsage({ module: "test", ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 0.9, repaired: false, userId: "tard" });
  assert.equal(userBudgetExhausted("tard", 1.2), true, "la dépense s'accumule sur toute la période");
  env.aiUserBudgetSince = before;
});

test("messages pour l'utilisatrice : marqués, les erreurs techniques ne le sont pas", async (t) => {
  await start(); t.after(stop);
  await signup({ email: "messages@example.com", password: "motdepasse1" });
  const wrong = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "messages@example.com", password: "mauvais-mdp" }) });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.pourUtilisatrice, true, "mot de passe faux : pas une session expirée");

  const session = await call("/auth/me", { headers: { Authorization: "Bearer faux" } });
  assert.equal(session.status, 401);
  assert.equal(session.body.pourUtilisatrice, undefined, "session : le frontend garde son message");

  const u = as((await signup({ email: "verrou@example.com", password: "motdepasse1" })).body.token);
  const brand = await u.send("POST", "/projects", { text: "Une marque de bijoux en perles pour femmes", overrides: { studio: "brand" } });
  const locked = await u.send("POST", `/projects/${brand.body.id}/regenerate`, { module: "names" });
  assert.equal(locked.status, 402);
  assert.equal(locked.body.pourUtilisatrice, true);
  assert.match(locked.body.error, /3\s000 FCFA/);

  const invalid = await u.send("POST", "/projects", { text: "court" });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.pourUtilisatrice, undefined);
});

test("vitrine d'une marque : un lien public, et les textes écrits pour ses clientes", async (t) => {
  await start(); t.after(stop);
  const u = as((await signup({ email: "vitrine@example.com", password: "motdepasse1" })).body.token);
  const p = await u.send("POST", "/projects", { text: "Une marque de bijoux en perles pour femmes", overrides: { studio: "brand" } });
  assert.match(p.body.link, /^i\/.+-[0-9a-f]{10}$/, "une marque a un lien, comme un Event");
  // Une marque se paie (hors lancement) : verrouillée, sa vitrine n'est pas publique.
  assert.equal((await call(`/public/i/${p.body.link.slice(2)}`)).status, 404);
  const co = await u.send("POST", "/billing/checkout", { kind: "project", projectId: p.body.id, method: "mtn_momo" });
  await u.send("POST", "/billing/_dev/resolve", { paymentId: co.body.paymentId });
  const pub = await call(`/public/i/${p.body.link.slice(2)}`);
  assert.equal(pub.status, 200);
  const full = (await u.get(`/projects/${p.body.id}`)).body;
  assert.equal(pub.body.tagline, full.modules.names.taglines[0]);
  assert.equal(pub.body.bio, full.modules.social.bio);
  assert.deepEqual(Object.keys(pub.body.photos).sort(), ["brand", "logo", "packaging", "product", "social"]);
});
