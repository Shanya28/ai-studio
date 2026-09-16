import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/index.js";
import type { Server } from "node:http";

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const start = () => new Promise<void>((r) => { server = createApp().listen(0, r); });
const stop = () => new Promise<void>((r) => { server.close(() => r()); });

const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};

test("la config de prix est publique et les économies annuelles sont calculées côté serveur", async (t) => {
  await start(); t.after(stop);
  const res = await call("/billing/config");
  assert.equal(res.status, 200);
  const creator = res.body.plans.find((p: any) => p.code === "creator");
  assert.equal(creator.priceMonthlyFcfa, 3900);
  assert.equal(creator.yearlySavingsFcfa, 7800);
  assert.equal(res.body.creditPacks.length, 3);
});

test("une inscription accorde les crédits gratuits, visibles via /billing/me", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "credits@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const me = await call("/billing/me", { headers: auth });
  assert.equal(me.body.plan, "free");
  assert.equal(me.body.creditBalance, 20);
});

test("un achat de pack de crédits reste en attente en bac à sable jusqu'à résolution explicite", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "pack@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: auth,
    body: JSON.stringify({ kind: "credit_pack", packId: "pack-100", method: "mtn_momo" }),
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.body.amountFcfa, 1500, "le montant vient de la table de prix serveur, jamais du client");
  assert.equal(checkout.body.status, "pending");
  assert.equal(checkout.body.redirectUrl, null);
  assert.match(checkout.body.instructions, /bac à sable/);

  const beforeResolve = await call("/billing/me", { headers: auth });
  assert.equal(beforeResolve.body.creditBalance, 20, "aucun crédit avant résolution explicite du paiement");

  const resolve = await call("/billing/_dev/resolve", {
    method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }),
  });
  assert.equal(resolve.status, 200);
  assert.equal(resolve.body.status, "successful");

  const afterResolve = await call("/billing/me", { headers: auth });
  assert.equal(afterResolve.body.creditBalance, 120, "20 crédits gratuits + 100 crédits du pack");

  // résoudre une deuxième fois ne double pas l'octroi
  const again = await call("/billing/_dev/resolve", {
    method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }),
  });
  assert.equal(again.body.alreadyProcessed, true);
  const stillSame = await call("/billing/me", { headers: auth });
  assert.equal(stillSame.body.creditBalance, 120);

  const history = await call("/billing/payments", { headers: auth });
  assert.equal(history.body.length, 1);
  assert.equal(history.body[0].status, "successful");
});

test("un abonnement Creator payé active le plan et l'échéance, avec les crédits du plan", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "creator@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: auth,
    body: JSON.stringify({ kind: "subscription", planCode: "creator", period: "monthly", method: "card" }),
  });
  assert.equal(checkout.body.amountFcfa, 3900);

  await call("/billing/_dev/resolve", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }) });

  const me = await call("/billing/me", { headers: auth });
  assert.equal(me.body.plan, "creator");
  assert.equal(me.body.status, "active");
  assert.ok(me.body.expiresAt);
  assert.equal(me.body.creditBalance, 320, "20 crédits gratuits de l'inscription + 300 du plan Creator");
});

test("régénérer un module dépense des crédits, et un solde épuisé bloque proprement", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "gate@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const created = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA" }),
  });
  const id = created.body.id;

  const before = await call("/billing/me", { headers: auth });
  assert.equal(before.body.creditBalance, 20);

  const regen = await call(`/projects/${id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
  assert.equal(regen.status, 200);
  const after = await call("/billing/me", { headers: auth });
  assert.equal(after.body.creditBalance, 18, "une régénération coûte 2 crédits");

  // épuiser le solde restant (18 crédits, 2 par appel = 9 appels)
  for (let i = 0; i < 9; i++) {
    const r = await call(`/projects/${id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
    assert.equal(r.status, 200);
  }
  const empty = await call("/billing/me", { headers: auth });
  assert.equal(empty.body.creditBalance, 0);

  const blocked = await call(`/projects/${id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
  assert.equal(blocked.status, 402);
  assert.equal(blocked.body.code, "INSUFFICIENT_CREDITS");
  assert.equal(blocked.body.creditsNeeded, 2);
});

test("le déclencheur de développement est introuvable si le paiement n'appartient pas à l'appelant", async (t) => {
  await start(); t.after(stop);
  const a = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "a-dev@example.com", password: "motdepasse1" }) });
  const b = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "b-dev@example.com", password: "motdepasse1" }) });
  const authA = { Authorization: `Bearer ${a.body.token}` };
  const authB = { Authorization: `Bearer ${b.body.token}` };

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: authA, body: JSON.stringify({ kind: "credit_pack", packId: "pack-100", method: "card" }),
  });
  const stolen = await call("/billing/_dev/resolve", {
    method: "POST", headers: authB, body: JSON.stringify({ paymentId: checkout.body.paymentId }),
  });
  assert.equal(stolen.status, 404);
});
