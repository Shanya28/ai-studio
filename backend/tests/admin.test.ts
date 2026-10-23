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
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

test("gestion : coûts par studio, santé, comptes, réglages, réservés à l'admin", async (t) => {
  await start(); t.after(stop);
  const admin = await signup({ email: "shanyaoniloude@gmail.com", password: "motdepasse1" });
  const cliente = await signup({ email: "cliente@example.com", password: "motdepasse1" });
  const A = bearer(admin.body.token), C = bearer(cliente.body.token);

  const created = await call("/projects", { method: "POST", headers: C, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  assert.equal(created.status, 201);

  for (const path of ["/admin/couts", "/admin/sante", "/admin/comptes", "/admin/reglages"])
    assert.equal((await call(path, { headers: C })).status, 403, path);

  // Les appels de la création sont rattachés à son projet et à son studio ; la lecture de la
  // demande, faite avant que le projet existe, reste sans studio.
  const costs = await call("/admin/couts?jours=7", { headers: A });
  assert.equal(costs.status, 200);
  const event = costs.body.rows.find((r: any) => r.studio === "event");
  assert.equal(event.projects, 1);
  assert.ok(event.calls > 1);
  assert.ok(costs.body.rows.some((r: any) => r.studio === null && r.calls >= 1));

  const health = await call("/admin/sante", { headers: A });
  assert.equal(health.body.modes.ai, "mock");
  assert.equal(health.body.budget.exhausted, false);
  assert.ok(health.body.last24h.textCalls > 1);
  assert.equal(health.body.last24h.textFailed, 0);

  // Une inscrite jamais confirmée : on peut lui renvoyer un code, pas à un compte confirmé.
  const pending = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "jamais-recu@example.com", password: "motdepasse1" }) });
  const accounts = await call("/admin/comptes", { headers: A });
  const pendingRow = accounts.body.find((u: any) => u.email === "jamais-recu@example.com");
  assert.equal(pendingRow.emailVerified, false);
  assert.equal(accounts.body.find((u: any) => u.email === "cliente@example.com").projects, 1);
  assert.equal((await call(`/admin/comptes/${pendingRow.id}/renvoyer-code`, { method: "POST", headers: A })).status, 200);
  const clienteRow = accounts.body.find((u: any) => u.email === "cliente@example.com");
  assert.equal((await call(`/admin/comptes/${clienteRow.id}/renvoyer-code`, { method: "POST", headers: A })).status, 409);
  assert.equal(pending.status, 201);

  // Suppression : l'email doit être retapé, et un compte de gestion est intouchable.
  const adminRow = accounts.body.find((u: any) => u.email === "shanyaoniloude@gmail.com");
  assert.equal((await call(`/admin/comptes/${adminRow.id}`, { method: "DELETE", headers: A, body: JSON.stringify({ email: "shanyaoniloude@gmail.com" }) })).status, 403);
  assert.equal((await call(`/admin/comptes/${pendingRow.id}`, { method: "DELETE", headers: A, body: JSON.stringify({ email: "autre@example.com" }) })).status, 400);
  assert.equal((await call(`/admin/comptes/${pendingRow.id}`, { method: "DELETE", headers: A, body: JSON.stringify({ email: "Jamais-Recu@example.com" }) })).status, 200);
  assert.ok(!(await call("/admin/comptes", { headers: A })).body.some((u: any) => u.email === "jamais-recu@example.com"));

  // Interrupteurs : fermer « Mon avis » le retire tout de suite, rouvrir le rend.
  const off = await call("/admin/reglages", { method: "PUT", headers: A, body: JSON.stringify({ feedbackOpen: false, aiDailyBudgetUsd: 25 }) });
  assert.deepEqual(off.body, { feedbackOpen: false, aiDailyBudgetUsd: 25, aiMonthlyBudgetUsd: 0, aiUserBudgetUsd: 0, aiUserBudgetSince: new Date().toISOString().slice(0, 7) + "-01" });
  assert.equal((await call("/auth/me", { headers: C })).body.feedbackOpen, false);
  assert.equal((await call("/feedback", { method: "POST", headers: C, body: JSON.stringify({ kind: "aime", message: "Super appli", view: "dashboard" }) })).status, 404);
  assert.equal((await call("/admin/sante", { headers: A })).body.budget.dailyBudgetUsd, 25);
  assert.equal((await call("/admin/reglages", { method: "PUT", headers: A, body: JSON.stringify({ aiDailyBudgetUsd: -1 }) })).status, 400);
  await call("/admin/reglages", { method: "PUT", headers: A, body: JSON.stringify({ feedbackOpen: true, aiDailyBudgetUsd: 10 }) });
  const monthly = await call("/admin/reglages", { method: "PUT", headers: A, body: JSON.stringify({ aiMonthlyBudgetUsd: 15 }) });
  assert.equal(monthly.body.aiMonthlyBudgetUsd, 15);
  assert.equal((await call("/admin/sante", { headers: A })).body.budget.monthlyBudgetUsd, 15);
  assert.equal((await call("/feedback", { method: "POST", headers: C, body: JSON.stringify({ kind: "aime", message: "Super appli", view: "dashboard" }) })).status, 201);
});
