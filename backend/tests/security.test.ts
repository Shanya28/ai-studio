import { test } from "node:test";
import assert from "node:assert/strict";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import { configProblems } from "../src/env.js";
import { pickOverrides } from "../src/ai/orchestrator.js";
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
const post = (path: string, body: unknown, token?: string) =>
  call(path, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) });

test("inscription : aucune session avant la confirmation, ni à l'inscription ni à la connexion", async (t) => {
  await start(); t.after(stop);
  const reg = await post("/auth/register", { email: "pas-encore@example.com", password: "motdepasse1" });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.token, undefined);

  const login = await post("/auth/login", { email: "pas-encore@example.com", password: "motdepasse1" });
  assert.equal(login.status, 200);
  assert.equal(login.body.requiresVerification, true);
  assert.equal(login.body.token, undefined);
  assert.ok(login.body.mockCode, "la connexion renvoie un nouveau code");

  const ok = await post("/auth/verify-email", { email: "pas-encore@example.com", code: login.body.mockCode });
  assert.equal(ok.status, 200);
  const after = await post("/auth/login", { email: "pas-encore@example.com", password: "motdepasse1" });
  assert.ok(after.body.token);
});

test("se connecter avant de confirmer ne tue pas le code du premier email", async (t) => {
  // Retour de test du 25 octobre 2026 : inscription, puis connexion « pour confirmer », et le
  // code reçu en premier était refusé parce que la connexion en avait envoyé un autre.
  await start(); t.after(stop);
  const reg = await post("/auth/register", { email: "premier-mail@example.com", password: "motdepasse1" });
  const login = await post("/auth/login", { email: "premier-mail@example.com", password: "motdepasse1" });
  assert.equal(login.body.requiresVerification, true);
  await post("/auth/resend-verification", { email: "premier-mail@example.com" });
  const ok = await post("/auth/verify-email", { email: "premier-mail@example.com", code: reg.body.mockCode });
  assert.equal(ok.status, 200, "le code du premier email reste valable");
  assert.ok(ok.body.token);
  const again = await post("/auth/verify-email", { email: "premier-mail@example.com", code: login.body.mockCode });
  assert.equal(again.status, 400, "une fois confirmée, les autres codes meurent");
});

test("redemander un code ne remet pas les essais faux à zéro", async (t) => {
  await start(); t.after(stop);
  const reg = await post("/auth/register", { email: "compteur@example.com", password: "motdepasse1" });
  const wrong = reg.body.mockCode === "111111" ? "222222" : "111111";
  for (let i = 0; i < 4; i++) await post("/auth/verify-email", { email: "compteur@example.com", code: wrong });
  const login = await post("/auth/login", { email: "compteur@example.com", password: "motdepasse1" });
  await post("/auth/verify-email", { email: "compteur@example.com", code: login.body.mockCode === wrong ? "333333" : wrong });
  const tropTard = await post("/auth/verify-email", { email: "compteur@example.com", code: login.body.mockCode });
  assert.equal(tropTard.status, 400);
});

test("adresse admin inscrite sans confirmation : aucun accès à l'espace admin", async (t) => {
  await start(); t.after(stop);
  const reg = await post("/auth/register", { email: "shanyaoniloude@gmail.com", password: "motdepasse1" });
  assert.equal(reg.body.token, undefined);
  const login = await post("/auth/login", { email: "shanyaoniloude@gmail.com", password: "motdepasse1" });
  assert.equal(login.body.token, undefined);
});

test("code de confirmation : il faut l'email, et cinq codes faux détruisent le code", async (t) => {
  await start(); t.after(stop);
  const reg = await post("/auth/register", { email: "devine@example.com", password: "motdepasse1" });
  const sansEmail = await post("/auth/verify-email", { code: reg.body.mockCode });
  assert.equal(sansEmail.status, 400);
  for (let i = 0; i < 5; i++) {
    const bad = await post("/auth/verify-email", { email: "devine@example.com", code: reg.body.mockCode === "111111" ? "222222" : "111111" });
    assert.equal(bad.status, 400);
  }
  const tropTard = await post("/auth/verify-email", { email: "devine@example.com", code: reg.body.mockCode });
  assert.equal(tropTard.status, 400, "le bon code ne marche plus après cinq essais faux");
});

test("changement de mot de passe : les anciennes sessions tombent, le jeton renvoyé reste valable", async (t) => {
  await start(); t.after(stop);
  const reg = await signup({ email: "vol@example.com", password: "motdepasse1" });
  const old = { Authorization: `Bearer ${reg.body.token}` };
  // iat est à la seconde : un jeton de la même seconde que le changement resterait valable.
  await new Promise((r) => setTimeout(r, 1100));
  const changed = await call("/auth/me/password", { method: "PUT", headers: old, body: JSON.stringify({ oldPassword: "motdepasse1", newPassword: "nouveaumotdepasse" }) });
  assert.equal(changed.status, 200);
  assert.equal((await call("/auth/me", { headers: old })).status, 401);
  assert.equal((await call("/auth/me", { headers: { Authorization: `Bearer ${changed.body.token}` } })).status, 200);
});

test("overrides : un client ne pose ni paidAt, ni userId, ni id, ni link, ni modules", async (t) => {
  await start(); t.after(stop);
  const victim = await signup({ email: "victime@example.com", password: "motdepasse1" });
  const attacker = await signup({ email: "pirate@example.com", password: "motdepasse1" });
  const vp = await post("/projects", { text: "Une marque de bijoux en perles pour femmes", overrides: { studio: "brand" } }, victim.body.token);

  const ap = await post("/projects", {
    text: "Une marque de bijoux en perles pour femmes",
    overrides: { studio: "brand", paidAt: "2026-01-01", id: vp.body.id, userId: victim.body.user.id, link: "i/vole", modules: { strategy: { faux: true } } },
  }, attacker.body.token);
  assert.equal(ap.status, 201);
  assert.equal(ap.body.access.unlocked, false, "paidAt ignoré : le Brand reste à payer");
  assert.notEqual(ap.body.id, vp.body.id, "id ignoré");
  assert.notEqual(ap.body.link, "i/vole");

  const still = await call(`/projects/${vp.body.id}`, { headers: { Authorization: `Bearer ${victim.body.token}` } });
  assert.equal(still.status, 200, "le projet de la victime est intact");
  assert.equal((await call("/projects", { headers: { Authorization: `Bearer ${victim.body.token}` } })).body.length, 1, "rien n'a été créé chez la victime");

  const o = pickOverrides({ studio: "inconnu", palette: "fluo", time: "25:00", budget: -5, title: "Mon titre" });
  assert.deepEqual(o, { title: "Mon titre" });
});

test("webhook forgé : refusé, le projet reste verrouillé", async (t) => {
  await start(); t.after(stop);
  const reg = await signup({ email: "webhook@example.com", password: "motdepasse1" });
  const p = await post("/projects", { text: "Une marque de bijoux en perles pour femmes", overrides: { studio: "brand" } }, reg.body.token);
  const co = await post("/billing/checkout", { kind: "project", projectId: p.body.id, method: "mtn_momo" }, reg.body.token);
  const res = await fetch(base() + "/billing/webhook", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentId: co.body.paymentId, transactionId: "faux", isPaymentSucces: true, status: "SUCCESS" }),
  });
  assert.equal(res.status, 401);
  const after = await call(`/projects/${p.body.id}`, { headers: { Authorization: `Bearer ${reg.body.token}` } });
  assert.equal(after.body.access.unlocked, false);
});

test("RSVP public : une réponse avec email ne se modifie pas sans cet email", async (t) => {
  await start(); t.after(stop);
  const reg = await signup({ email: "fete@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const p = await post("/projects", { text: "anniversaire 20 personnes budget 100 000 FCFA" }, reg.body.token);
  const slug = p.body.link.slice(2);

  assert.equal((await post(`/public/i/${slug}/rsvp`, { name: "Awa", status: "Vient", email: "awa@example.com" })).status, 201);
  const usurpe = await post(`/public/i/${slug}/rsvp`, { name: "awa", status: "Ne vient pas", email: "pirate@example.com" });
  assert.equal(usurpe.status, 409);
  const elle = await post(`/public/i/${slug}/rsvp`, { name: "Awa", status: "Peut-être", email: "awa@example.com" });
  assert.equal(elle.status, 201);

  const now = await call(`/projects/${p.body.id}`, { headers: auth });
  assert.deepEqual(now.body.guestList.map((g: any) => [g.name, g.status, g.email]), [["Awa", "Peut-être", "awa@example.com"]]);
});

test("production : refus sans secret JWT, simple avertissement sans Resend ou sans paiement", () => {
  const ok = { nodeEnv: "production", jwtSecret: "x".repeat(40), emailMode: "resend", paymentMode: "momo_manual", kkiapayPublicKey: "", kkiapayPrivateKey: "", kkiapaySecret: "" };
  assert.deepEqual(configProblems(ok), { blocking: [], warnings: [] });
  assert.equal(configProblems({ ...ok, jwtSecret: "dev-secret-change-me" }).blocking.length, 1);
  assert.equal(configProblems({ ...ok, paymentMode: "kkiapay", kkiapaySecret: "s" }).blocking.length, 1);
  const sansResend = configProblems({ ...ok, emailMode: "mock", paymentMode: "sandbox" });
  assert.equal(sansResend.blocking.length, 0);
  assert.equal(sansResend.warnings.length, 2);
  const liensLocaux = configProblems({ ...ok, frontendUrl: "http://localhost:5173", publicBaseUrl: "http://localhost:3000" });
  assert.equal(liensLocaux.blocking.length, 0);
  assert.equal(liensLocaux.warnings.length, 2);
  assert.equal(configProblems({ ...ok, frontendUrl: "https://wurastudio.app", publicBaseUrl: "https://api.wurastudio.app" }).warnings.length, 0);
  assert.deepEqual(configProblems({ ...ok, nodeEnv: "development", jwtSecret: "" }), { blocking: [], warnings: [] });
});
