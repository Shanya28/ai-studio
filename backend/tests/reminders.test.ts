import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/index.js";
import { checkAndSendDueReminders } from "../src/email/reminders.js";
import type { Server } from "node:http";

let server: Server;
const base = () => `http://127.0.0.1:${(server.address() as any).port}`;
const start = () => new Promise<void>((r) => { server = createApp().listen(0, r); });
const stop = () => new Promise<void>((r) => { server.close(() => r()); });

const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(base() + path, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  return { status: res.status, body: await res.json().catch(() => null) as any };
};

test("rappel programmé : envoyé une fois passé l'heure, jamais avant, jamais deux fois", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "organisatrice@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const created = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA" }),
  });
  const id = created.body.id;

  // Ajoute une invitée avec email, programme le rappel dans le futur : rien ne doit partir.
  await call(`/projects/${id}`, {
    method: "PATCH", headers: auth,
    body: JSON.stringify({
      guestList: [{ name: "Awa", status: "Vient", via: "manuel", email: "awa@example.com" }],
      reminderScheduledAt: new Date(Date.now() + 60_000).toISOString(),
    }),
  });
  await checkAndSendDueReminders();
  let p = await call(`/projects/${id}`, { headers: auth });
  assert.equal(p.body.reminderSentAt, null, "pas encore l'heure : rien envoyé");

  // Reprogramme dans le passé : doit partir au prochain passage du minuteur.
  await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ reminderScheduledAt: new Date(Date.now() - 60_000).toISOString() }) });
  await checkAndSendDueReminders();
  p = await call(`/projects/${id}`, { headers: auth });
  assert.ok(p.body.reminderSentAt, "l'heure est passée : envoyé");
  const firstSentAt = p.body.reminderSentAt;

  // Un second passage du minuteur ne renvoie pas (reminderSentAt déjà posé).
  await checkAndSendDueReminders();
  p = await call(`/projects/${id}`, { headers: auth });
  assert.equal(p.body.reminderSentAt, firstSentAt, "jamais renvoyé une deuxième fois");
});

test("PATCH guestList : email invalide rejeté, invitée sans email jamais bloquante", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "invalide@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const created = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const id = created.body.id;

  const bad = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ guestList: [{ name: "X", status: "Vient", via: "manuel", email: "pas-un-email" }] }) });
  assert.equal(bad.status, 400);

  const ok = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ guestList: [{ name: "X", status: "Vient", via: "manuel" }] }) });
  assert.equal(ok.status, 200);
});

test("RSVP public : l'invitée peut laisser son email elle-même, sans que l'organisatrice la ressaisisse", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "rsvp-email@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const created = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const slug = created.body.link.replace(/^i\//, "");

  await call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify({ name: "Ines", status: "Vient", email: "ines@example.com" }) });
  const p = await call(`/projects/${created.body.id}`, { headers: auth });
  assert.equal(p.body.guestList[0].email, "ines@example.com");
});

test("RSVP public : le honeypot rempli renvoie un faux succès sans rien écrire", async (t) => {
  await start(); t.after(stop);
  const reg = await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "honeypot@example.com", password: "motdepasse1" }) });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const created = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const slug = created.body.link.replace(/^i\//, "");

  const spam = await call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify({ name: "Robot", status: "Vient", website: "http://spam.example" }) });
  assert.equal(spam.status, 201); // même réponse qu'un vrai succès : ne jamais indiquer au robot qu'il est repéré
  const p = await call(`/projects/${created.body.id}`, { headers: auth });
  assert.equal(p.body.guestList.length, 0); // mais rien n'a été écrit
});
