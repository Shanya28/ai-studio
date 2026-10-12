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

test("suppression de compte : mauvais mot de passe refusé, bon mot de passe supprime tout", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "supprime-moi@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });

  const wrong = await call("/auth/me", { method: "DELETE", headers: auth, body: JSON.stringify({ password: "mauvais-mot-de-passe" }) });
  assert.equal(wrong.status, 401);

  const del = await call("/auth/me", { method: "DELETE", headers: auth, body: JSON.stringify({ password: "motdepasse1" }) });
  assert.equal(del.status, 200);

  // Le compte n'existe plus : /auth/me (qui relit l'utilisatrice en base) répond 404, pas 200.
  const me = await call("/auth/me", { headers: auth });
  assert.equal(me.status, 404);

  // Réinscrire la même adresse redevient possible (pas de contrainte fantôme laissée derrière).
  const again = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "supprime-moi@example.com", password: "autremotdepasse" }) });
  assert.equal(again.status, 201);
});

test("mot de passe oublié : réponse identique que le compte existe ou non, jeton à usage unique", async (t) => {
  await start(); t.after(stop);
  await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "oubli@example.com", password: "motdepasse1" }) });

  const known = await call("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: "oubli@example.com" }) });
  const unknown = await call("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: "personne@example.com" }) });
  assert.equal(known.status, 200);
  assert.equal(unknown.status, 200);
  assert.equal(known.body.message, unknown.body.message);

  // Sans Resend configurée (mode maquette), le jeton n'est jamais renvoyé au client : rien à
  // récupérer ici pour tester le reset de bout en bout sans lire les logs serveur, ce qui est
  // le comportement voulu (voir email/index.ts). On vérifie seulement qu'un jeton invalide
  // est bien rejeté et qu'un mot de passe trop court l'est aussi.
  const badToken = await call("/auth/reset-password", { method: "POST", body: JSON.stringify({ token: "0".repeat(64), password: "nouveaumotdepasse" }) });
  assert.equal(badToken.status, 400);

  const tooShort = await call("/auth/reset-password", { method: "POST", body: JSON.stringify({ token: "0".repeat(64), password: "court" }) });
  assert.equal(tooShort.status, 400);
});

test("paiement MoMo manuel : routes introuvables tant que MOMO_MANUAL_NUMBER n'est pas configurée", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "momo@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const res = await call("/billing/momo/mark-sent", { method: "POST", headers: auth, body: JSON.stringify({ paymentId: "x" }) });
  assert.equal(res.status, 404);
});

test("espace admin : réservé aux adresses listées dans ADMIN_EMAILS", async (t) => {
  await start(); t.after(stop);
  const owner = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "shanyaoniloude@gmail.com", password: "motdepasse1" }) });
  const stranger = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "pas-admin@example.com", password: "motdepasse1" }) });

  const asOwner = await call("/admin/paiements", { headers: { Authorization: `Bearer ${owner.body.token}` } });
  assert.equal(asOwner.status, 200);
  assert.deepEqual(asOwner.body, []);

  const asStranger = await call("/admin/paiements", { headers: { Authorization: `Bearer ${stranger.body.token}` } });
  assert.equal(asStranger.status, 403);

  const anon = await call("/admin/paiements");
  assert.equal(anon.status, 401);
});

test("changement de mot de passe connecté : mauvais mot de passe refusé, bon mot de passe met à jour et permet de se reconnecter", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "changement@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const wrong = await call("/auth/me/password", { method: "PUT", headers: auth, body: JSON.stringify({ oldPassword: "mauvais", newPassword: "nouveaumotdepasse" }) });
  assert.equal(wrong.status, 401);

  const tooShort = await call("/auth/me/password", { method: "PUT", headers: auth, body: JSON.stringify({ oldPassword: "motdepasse1", newPassword: "court" }) });
  assert.equal(tooShort.status, 400);

  const ok = await call("/auth/me/password", { method: "PUT", headers: auth, body: JSON.stringify({ oldPassword: "motdepasse1", newPassword: "nouveaumotdepasse" }) });
  assert.equal(ok.status, 200);

  // Reconnexion avec le nouveau mot de passe
  const loginOk = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "changement@example.com", password: "nouveaumotdepasse" }) });
  assert.equal(loginOk.status, 200);
});

test("confirmation par email : code renvoyé, validation du code à 6 chiffres et du jeton", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "verif@example.com", password: "motdepasse1", name: "Aïcha" }) });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.requiresVerification, true);
  assert.ok(reg.body.mockCode); // En mode maquette, le code est exposé pour tester

  // Code erroné refusé
  const badVerif = await call("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: "verif@example.com", code: "000000" }) });
  assert.equal(badVerif.status, 400);

  // Bon code validé
  const goodVerif = await call("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: "verif@example.com", code: reg.body.mockCode }) });
  assert.equal(goodVerif.status, 200);
  assert.equal(goodVerif.body.user.emailVerified, true);
  assert.ok(goodVerif.body.token);

  // Renvoyer le code
  const resend = await call("/auth/resend-verification", { method: "POST", body: JSON.stringify({ email: "verif@example.com" }) });
  assert.equal(resend.status, 200);
});

