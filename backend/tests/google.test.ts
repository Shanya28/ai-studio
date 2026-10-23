import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import jwt from "jsonwebtoken";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import { env } from "../src/env.js";
import { setGoogleVerifier, verifyGoogleIdToken, verifyWithGoogleKeys, type GoogleIdentity } from "../src/http/googleAuth.js";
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
const google = (credential: string) => call("/auth/google", { method: "POST", body: JSON.stringify({ credential }) });

test("connexion Google : nouveau compte, même compte au retour, compte jamais confirmé repris", async (t) => {
  env.googleClientId = "test-client.apps.googleusercontent.com";
  // Faux vérificateur : « jeton-<email> » vaut une identité Google vérifiée, le reste est refusé.
  setGoogleVerifier(async (tok): Promise<GoogleIdentity | null> => tok.startsWith("jeton-xxxxxxxxxxxxxxx-") ? { email: tok.slice(22), name: "Awa", sub: "1" } : null);
  await start(); t.after(async () => { await stop(); env.googleClientId = ""; });

  assert.equal((await call("/auth/config")).body.googleClientId, "test-client.apps.googleusercontent.com");

  const first = await google("jeton-xxxxxxxxxxxxxxx-awa@example.com");
  assert.equal(first.status, 200);
  assert.equal(first.body.user.email, "awa@example.com");
  assert.equal(first.body.user.name, "Awa");
  assert.equal((await call("/auth/me", { headers: { Authorization: `Bearer ${first.body.token}` } })).status, 200);
  const again = await google("jeton-xxxxxxxxxxxxxxx-awa@example.com");
  assert.equal(again.body.user.id, first.body.user.id, "même adresse, même compte");

  assert.equal((await google("faux-jeton-xxxxxxxxxxxxxxxxxx")).status, 401);

  // Quelqu'un a inscrit l'adresse de Fatou avec son propre mot de passe, sans pouvoir la
  // confirmer. Quand Fatou arrive par Google, ce mot de passe ne doit plus rien ouvrir.
  const squat = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "fatou@example.com", password: "motdepasse-intrus" }) });
  assert.equal(squat.status, 201);
  const fatou = await google("jeton-xxxxxxxxxxxxxxx-fatou@example.com");
  assert.equal(fatou.status, 200);
  const intrus = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "fatou@example.com", password: "motdepasse-intrus" }) });
  assert.equal(intrus.status, 401);

  // Un compte déjà confirmé par email garde son mot de passe : Google ouvre le même compte.
  const mariam = await signup({ email: "mariam@example.com", password: "motdepasse1" });
  const viaGoogle = await google("jeton-xxxxxxxxxxxxxxx-mariam@example.com");
  assert.equal(viaGoogle.body.user.id, mariam.body.user.id);
  assert.equal((await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "mariam@example.com", password: "motdepasse1" }) })).status, 200);
});

test("connexion Google : sans identifiant client, le bouton n'existe pas", async (t) => {
  env.googleClientId = "";
  await start(); t.after(stop);
  assert.equal((await call("/auth/config")).body.googleClientId, null);
  assert.equal((await google("jeton-xxxxxxxxxxxxxxx-awa@example.com")).status, 404);
});

test("jeton Google : signature, destinataire et adresse vérifiée contrôlés", async (t) => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "cle-1", alg: "RS256", use: "sig" };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ keys: [jwk] }), { headers: { "cache-control": "max-age=60" } })) as typeof fetch;
  env.googleClientId = "wura.apps.googleusercontent.com";
  setGoogleVerifier(verifyWithGoogleKeys); // le premier test l'avait remplacé par un faux
  t.after(() => { globalThis.fetch = realFetch; env.googleClientId = ""; });

  const make = (claims: Record<string, unknown>, opts: jwt.SignOptions = {}) => jwt.sign(
    { email: "awa@example.com", email_verified: true, sub: "42", given_name: "Awa", ...claims }, privateKey,
    { algorithm: "RS256", keyid: "cle-1", issuer: "https://accounts.google.com", audience: "wura.apps.googleusercontent.com", expiresIn: 300, ...opts });

  assert.deepEqual(await verifyGoogleIdToken(make({})), { email: "awa@example.com", name: "Awa", sub: "42" });
  assert.equal(await verifyGoogleIdToken(make({}, { audience: "autre-appli" })), null, "jeton fait pour une autre appli");
  assert.equal(await verifyGoogleIdToken(make({ email_verified: false })), null, "adresse non vérifiée par Google");
  assert.equal(await verifyGoogleIdToken(make({}, { issuer: "https://pirate.example" })), null);
  const { privateKey: other } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const forged = jwt.sign({ email: "awa@example.com", email_verified: true, sub: "42" }, other,
    { algorithm: "RS256", keyid: "cle-1", issuer: "https://accounts.google.com", audience: "wura.apps.googleusercontent.com" });
  assert.equal(await verifyGoogleIdToken(forged), null, "signé par une autre clé que celle de Google");
});
