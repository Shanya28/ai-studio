import { test } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";

// Mode KKiaPay avec ses clés, posé avant le chargement de l'appli (env.ts lit au démarrage).
// L'API KKiaPay est simulée : seul l'appel du serveur vers api-sandbox.kkiapay.me est intercepté.
process.env.PAYMENT_PROVIDER = "kkiapay";
process.env.KKIAPAY_PUBLIC_KEY = "pub";
process.env.KKIAPAY_PRIVATE_KEY = "priv";
process.env.KKIAPAY_SECRET = "secret";

const transactions: Record<string, { status: string; amount: number }> = {};
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: RequestInit) => {
  const url = String(input);
  if (url.startsWith("https://api-sandbox.kkiapay.me/")) {
    assert.equal((init?.headers as any)["x-secret-key"], "secret");
    const { transactionId } = JSON.parse(String(init?.body));
    const tx = transactions[transactionId];
    return new Response(JSON.stringify(tx ?? { status: "FAILED" }), { status: tx ? 200 : 404 });
  }
  return realFetch(input, init);
}) as typeof fetch;

const { createApp } = await import("../src/index.js");
const { signupWith } = await import("./signup.js");

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};
const signup = signupWith(call);
const post = (path: string, body: unknown, token: string) =>
  call(path, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });

test("KKiaPay : seule une transaction réussie, relue chez KKiaPay, au bon montant et jamais réutilisée, débloque", async (t) => {
  await new Promise<void>((r) => { server = createApp().listen(0, r); });
  t.after(() => new Promise<void>((r) => server.close(() => r())));
  const reg = await signup({ email: "kkia@example.com", password: "motdepasse1" });
  const tok = reg.body.token;
  const newLockedBrand = async () => {
    const p = await post("/projects", { text: "Une marque de bijoux en perles pour femmes", overrides: { studio: "brand" } }, tok);
    const co = await post("/billing/checkout", { kind: "project", projectId: p.body.id, method: "mtn_momo" }, tok);
    return { projectId: p.body.id as string, paymentId: co.body.paymentId as string, amount: co.body.amountFcfa as number };
  };
  const unlocked = async (id: string) => (await call(`/projects/${id}`, { headers: { Authorization: `Bearer ${tok}` } })).body.access.unlocked;

  const a = await newLockedBrand();
  // Transaction inconnue de KKiaPay, puis montant trop faible : refusées.
  assert.equal((await post("/billing/kkiapay/verify", { paymentId: a.paymentId, transactionId: "inventee" }, tok)).status, 400);
  transactions.petite = { status: "SUCCESS", amount: a.amount - 1 };
  assert.equal((await post("/billing/kkiapay/verify", { paymentId: a.paymentId, transactionId: "petite" }, tok)).status, 400);
  assert.equal(await unlocked(a.projectId), false);

  // Un webhook qui dit « SUCCESS » sans que KKiaPay le confirme : refusé.
  const forged = await fetch(base() + "/billing/webhook", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transactionId: "inventee", isPaymentSucces: true, stateData: { paymentId: a.paymentId } }) });
  assert.equal(forged.status, 400);
  assert.equal(await unlocked(a.projectId), false);

  // La vraie transaction débloque.
  transactions.vraie = { status: "SUCCESS", amount: a.amount };
  assert.equal((await post("/billing/kkiapay/verify", { paymentId: a.paymentId, transactionId: "vraie" }, tok)).status, 200);
  assert.equal(await unlocked(a.projectId), true);

  // La même transaction ne paie pas un deuxième projet.
  const b = await newLockedBrand();
  assert.equal((await post("/billing/kkiapay/verify", { paymentId: b.paymentId, transactionId: "vraie" }, tok)).status, 409);
  assert.equal(await unlocked(b.projectId), false);
});
