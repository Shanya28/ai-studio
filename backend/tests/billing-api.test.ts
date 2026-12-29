import { test } from "node:test";
import assert from "node:assert/strict";
import { signupWith } from "./signup.js";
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
const signup = signupWith(call);

test("la config de prix est publique : offres et prix par projet", async (t) => {
  await start(); t.after(stop);
  const res = await call("/billing/config");
  assert.equal(res.status, 200);
  const creator = res.body.plans.find((p: any) => p.code === "creator");
  assert.equal(creator.priceMonthlyFcfa, 4900);
  assert.equal(creator.yearlySavingsFcfa, 9800);
  assert.equal(res.body.projectPriceFcfa, 3000);
});

const BRAND = "je veux créer une marque de bijoux inspirée des fleurs, couleurs sauge";

test("débloquer un projet à l'unité : montant serveur, rien avant résolution, projet complet après", async (t) => {
  await start(); t.after(stop);
  const reg = await signup({ email: "brand@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const brand = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND }) });
  assert.equal(brand.body.access.unlocked, false, "Brand se paie dès le premier projet");
  assert.ok(brand.body.modules.names, "l'aperçu (positionnement, noms) est visible");
  assert.equal(brand.body.modules.products, undefined);
  assert.ok(brand.body.teaser.products.length >= 3, "les noms des pièces, sans prix");
  assert.ok(brand.body.teaser.launchPhases.length >= 3);
  assert.equal(JSON.stringify(brand.body.teaser).includes("FCFA"), false);
  assert.equal(brand.body.modules.images, undefined, "aucune photo dans l'aperçu");

  // Aucune action sur une marque verrouillée, ni page publique.
  const path = `/projects/${brand.body.id}`;
  const regen = await call(`${path}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "names" }) });
  assert.equal(regen.status, 402);
  assert.equal(regen.body.code, "PROJECT_LOCKED");
  assert.equal(regen.body.priceFcfa, 3000);
  assert.equal((await call(`${path}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "scalePrices", factor: 0.9 }] }) })).status, 402);
  assert.equal((await call(path, { method: "PATCH", headers: auth, body: JSON.stringify({ title: "Nouveau titre" }) })).status, 402);
  assert.equal((await call(`/public/${brand.body.link}`)).status, 404);

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: auth,
    body: JSON.stringify({ kind: "project", projectId: brand.body.id, method: "mtn_momo" }),
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.body.amountFcfa, 3000, "le montant vient de la table de prix serveur, jamais du client");
  assert.equal(checkout.body.status, "pending");
  assert.match(checkout.body.instructions, /bac à sable/);

  const stillLocked = await call(`/projects/${brand.body.id}`, { headers: auth });
  assert.equal(stillLocked.body.access.unlocked, false, "rien avant résolution explicite du paiement");

  const resolve = await call("/billing/_dev/resolve", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }) });
  assert.equal(resolve.body.status, "successful");

  const unlocked = await call(`/projects/${brand.body.id}`, { headers: auth });
  assert.equal(unlocked.body.access.reason, "paid");
  assert.ok(unlocked.body.modules.products, "les textes générés à la création reviennent tels quels, sans regénération");

  // résoudre une deuxième fois ne fait rien de plus, et un projet déjà ouvert ne se rachète pas
  const again = await call("/billing/_dev/resolve", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }) });
  assert.equal(again.body.alreadyProcessed, true);
  const twice = await call("/billing/checkout", { method: "POST", headers: auth, body: JSON.stringify({ kind: "project", projectId: brand.body.id, method: "mtn_momo" }) });
  assert.equal(twice.status, 400);

  const history = await call("/billing/payments", { headers: auth });
  assert.equal(history.body.length, 1);
  assert.equal(history.body[0].projectId, brand.body.id);
});

test("un abonnement Créatrice payé active le plan et ouvre toutes les marques", async (t) => {
  await start(); t.after(stop);
  const reg = await signup({ email: "creator@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const brand = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND }) });
  assert.equal(brand.body.access.unlocked, false);

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: auth,
    body: JSON.stringify({ kind: "subscription", planCode: "creator", period: "monthly", method: "card" }),
  });
  assert.equal(checkout.body.amountFcfa, 4900);
  await call("/billing/_dev/resolve", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: checkout.body.paymentId }) });

  const me = await call("/billing/me", { headers: auth });
  assert.equal(me.body.plan, "creator");
  assert.equal(me.body.status, "active");
  assert.ok(me.body.expiresAt);
  const opened = await call(`/projects/${brand.body.id}`, { headers: auth });
  assert.equal(opened.body.access.reason, "premium");
  assert.ok(opened.body.modules.packaging);
});

test("le déclencheur de développement est introuvable si le paiement n'appartient pas à l'appelant", async (t) => {
  await start(); t.after(stop);
  const a = await signup({ email: "a-dev@example.com", password: "motdepasse1" });
  const b = await signup({ email: "b-dev@example.com", password: "motdepasse1" });
  const authA = { Authorization: `Bearer ${a.body.token}` };
  const authB = { Authorization: `Bearer ${b.body.token}` };

  const checkout = await call("/billing/checkout", {
    method: "POST", headers: authA, body: JSON.stringify({ kind: "subscription", planCode: "creator", period: "yearly", method: "card" }),
  });
  const stolen = await call("/billing/_dev/resolve", {
    method: "POST", headers: authB, body: JSON.stringify({ paymentId: checkout.body.paymentId }),
  });
  assert.equal(stolen.status, 404);
});
