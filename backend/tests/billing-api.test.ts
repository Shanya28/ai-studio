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

test("la config de prix est publique : offres, prix par projet et projets gratuits", async (t) => {
  await start(); t.after(stop);
  const res = await call("/billing/config");
  assert.equal(res.status, 200);
  const creator = res.body.plans.find((p: any) => p.code === "creator");
  assert.equal(creator.priceMonthlyFcfa, 4900);
  assert.equal(creator.yearlySavingsFcfa, 9800);
  assert.deepEqual(res.body.projectPrices, { event: 1500, brand: 3000, beauty: null, tech: null, money: null });
  assert.deepEqual(res.body.freeFullProjects, { event: 1, brand: 0 });
});

const EVENT = "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA";
const BRAND = "je veux créer une marque de bijoux inspirée des fleurs, couleurs sauge";

test("le premier projet Event est complet et gratuit avec mention, le deuxième arrive verrouillé et expurgé", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "event2@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const first = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: EVENT }) });
  assert.equal(first.status, 201);
  assert.equal(first.body.access.reason, "free_allowance");
  assert.equal(first.body.access.branding, true);
  assert.ok(first.body.modules.budget, "projet complet");

  const second = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: EVENT }) });
  assert.equal(second.body.access.unlocked, false);
  assert.equal(second.body.access.priceFcfa, 1500);
  assert.ok(second.body.modules.theme, "le thème reste visible, de quoi donner envie");
  assert.equal(second.body.modules.budget, undefined, "le budget ne part jamais sur le réseau tant que ce n'est pas payé");
  assert.equal(second.body.modules.invitation, undefined);
  assert.deepEqual(Object.keys(second.body.modules.images), ["mood0"], "une seule photo d'aperçu");
  // L'aperçu décrit la structure de ce qui attend derrière le verrou, jamais une valeur.
  const teaser = second.body.teaser;
  assert.ok(teaser.budgetCategories.length >= 4, "les catégories du budget, sans montants");
  assert.ok(teaser.shoppingGroups.every((g: any) => typeof g.group === "string" && g.count > 0));
  assert.equal(teaser.messages.length, 4);
  assert.ok(teaser.checklistCount > 0 && teaser.scheduleSteps > 0 && teaser.playlistMoments.length > 0);
  assert.equal(JSON.stringify(second.body).includes("whatsapp"), false, "aucun texte de message ne fuit");
  assert.equal(first.body.teaser, undefined, "un projet ouvert n'a pas d'aperçu : il a tout");

  // Relire ou lister le projet donne la même version expurgée.
  const fetched = await call(`/projects/${second.body.id}`, { headers: auth });
  assert.equal(fetched.body.modules.budget, undefined);

  // Aucune action sur un projet verrouillé : régénération, opérations, édition.
  const regen = await call(`/projects/${second.body.id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
  assert.equal(regen.status, 402);
  assert.equal(regen.body.code, "PROJECT_LOCKED");
  assert.equal(regen.body.priceFcfa, 1500);
  const ops = await call(`/projects/${second.body.id}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "setBudget", value: 90000 }] }) });
  assert.equal(ops.status, 402);
  const patch = await call(`/projects/${second.body.id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ title: "Nouveau titre" }) });
  assert.equal(patch.status, 402);

  // Sa page publique n'existe pas tant qu'il n'est pas débloqué ; celle du premier porte la mention.
  const publicLocked = await call(`/public/${second.body.link}`);
  assert.equal(publicLocked.status, 404);
  const publicFree = await call(`/public/${first.body.link}`);
  assert.equal(publicFree.status, 200);
  assert.equal(publicFree.body.branding, true);

  // Le premier projet, lui, se retravaille librement, sans compteur.
  const regenFree = await call(`/projects/${first.body.id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
  assert.equal(regenFree.status, 200);
});

test("débloquer un projet à l'unité : montant serveur, rien avant résolution, projet complet et sans mention après", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "brand@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const brand = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND }) });
  assert.equal(brand.body.studio, "brand");
  assert.equal(brand.body.access.unlocked, false, "Brand se paie dès le premier projet");
  assert.ok(brand.body.modules.names, "l'aperçu (positionnement, noms) est visible");
  assert.equal(brand.body.modules.products, undefined);
  assert.ok(brand.body.teaser.products.length >= 3, "les noms des pièces, sans prix");
  assert.ok(brand.body.teaser.launchPhases.length >= 3);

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
  assert.equal(unlocked.body.access.branding, false);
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

test("un abonnement Créatrice payé active le plan et ouvre tous les projets, sans mention", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "creator@example.com", password: "motdepasse1" }) });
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
  assert.equal(opened.body.access.branding, false);
  assert.ok(opened.body.modules.packaging);
});

test("le déclencheur de développement est introuvable si le paiement n'appartient pas à l'appelant", async (t) => {
  await start(); t.after(stop);
  const a = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "a-dev@example.com", password: "motdepasse1" }) });
  const b = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "b-dev@example.com", password: "motdepasse1" }) });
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
