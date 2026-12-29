import { test } from "node:test";
import assert from "node:assert/strict";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import { referralRewardExpiry } from "../src/domain/billing.js";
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

test("parrainage : compté par le serveur, mois offert une seule fois après 5 filleules actives", async (t) => {
  await start(); t.after(stop);
  const marraine = as((await signup({ email: "marraine@example.com", password: "motdepasse1" })).body.token);
  const first = await marraine.get("/auth/referral");
  assert.match(first.body.code, /^[a-z0-9]{8}$/);
  assert.equal(first.body.count, 0);
  assert.equal((await marraine.get("/auth/referral")).body.code, first.body.code, "le code ne change pas");

  // Ses préférences, qu'elle écrit elle-même, ne comptent pas.
  await marraine.send("PUT", "/auth/me/prefs", { referralsCount: 99 });
  assert.equal((await marraine.get("/auth/referral")).body.count, 0);

  // Une inscrite sans projet ne compte pas encore.
  const filleules = [];
  for (let i = 0; i < 5; i++) {
    const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: `filleule${i}@example.com`, password: "motdepasse1", ref: first.body.code }) });
    const ok = await call("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: `filleule${i}@example.com`, code: reg.body.mockCode }) });
    filleules.push(as(ok.body.token));
  }
  assert.equal((await marraine.get("/auth/referral")).body.count, 0, "inscrites, mais sans projet");

  for (const f of filleules) await f.send("POST", "/projects", { text: "je lance une marque de bougies parfumées" });
  // La vérification part sans bloquer la création : on laisse au serveur le temps de la faire.
  await new Promise((r) => setTimeout(r, 200));
  const done = await marraine.get("/auth/referral");
  assert.equal(done.body.count, 5);
  assert.ok(done.body.rewardGrantedAt, "mois accordé");
  const sub = await marraine.get("/billing/me");
  assert.equal(sub.body.plan, "creator");
  const expiry = sub.body.expiresAt;

  // Une sixième filleule ne rajoute pas un deuxième mois.
  const reg6 = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "filleule5@example.com", password: "motdepasse1", ref: first.body.code }) });
  const ok6 = await call("/auth/verify-email", { method: "POST", body: JSON.stringify({ email: "filleule5@example.com", code: reg6.body.mockCode }) });
  await as(ok6.body.token).send("POST", "/projects", { text: "je lance une marque de bougies parfumées" });
  await new Promise((r) => setTimeout(r, 200));
  assert.equal((await marraine.get("/billing/me")).body.expiresAt, expiry);

  // Un code inconnu n'empêche pas l'inscription.
  assert.equal((await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "sans-marraine@example.com", password: "motdepasse1", ref: "inconnu1" }) })).status, 201);
});

test("mois offert : après l'abonnement en cours, sinon après le lancement, sinon dès aujourd'hui", () => {
  const now = new Date("2026-10-22T10:00:00Z");
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  assert.equal(iso(referralRewardExpiry(now, null, null)), "2026-11-22");
  assert.equal(iso(referralRewardExpiry(now, new Date("2027-01-01T00:00:00Z"), null)), "2027-02-01");
  assert.equal(iso(referralRewardExpiry(now, new Date("2027-01-01T00:00:00Z"), new Date("2027-03-15T00:00:00Z"))), "2027-04-15");
});
