import { test } from "node:test";
import assert from "node:assert/strict";
import { signupWith } from "./signup.js";
import { createApp } from "../src/index.js";
import { store } from "../src/store/index.js";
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

/** Une marque complète, comme pendant le lancement gratuit (éteint par défaut dans les tests). */
function openForAll(t: { after: (fn: () => void) => void }) { process.env.LAUNCH_FREE = "true"; t.after(() => { delete process.env.LAUNCH_FREE; }); }
const BRAND = "je lance une marque de bijoux en perles, rose et argent, à Cotonou";

test("parcours complet : compte, marque, boutique publique, édition, assistant", async (t) => {
  openForAll(t);
  await start();
  t.after(stop);

  const health = await call("/health");
  assert.equal(health.body.ok, true);

  const reg = await signup({ email: "shanya@example.com", password: "motdepasse1", name: "Shanya" });
  assert.equal(reg.status, 201);
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  assert.equal((await signup({ email: "shanya@example.com", password: "motdepasse1" })).status, 409);
  assert.equal((await signup({ email: "a@b.co", password: "court" })).status, 400);
  assert.equal((await call("/projects")).status, 401);

  const created = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND, overrides: { title: "Perle Noire" } }) });
  assert.equal(created.status, 201);
  const id = created.body.id, path = `/projects/${id}`;
  assert.equal(created.body.title, "Perle Noire", "le nom qu'elle a donné l'emporte");
  assert.equal(created.body.palette, "rose-argent");
  assert.equal(created.body.place, "Cotonou");

  const list = await call("/projects", { headers: auth });
  assert.deepEqual(list.body.map((p: any) => p.id), [id]);

  // la marque d'une autre personne reste invisible
  const other = await signup({ email: "autre@example.com", password: "motdepasse1" });
  assert.equal((await call(path, { headers: { Authorization: `Bearer ${other.body.token}` } })).status, 404);

  // boutique publique, sans compte
  const page = await call(`/public/${created.body.link}`);
  assert.equal(page.status, 200);
  assert.equal(page.body.title, "Perle Noire");
  assert.deepEqual(Object.keys(page.body.strategy), ["promesse"], "ni valeurs, ni cible, ni positionnement");

  // édition manuelle
  const patched = await call(path, { method: "PATCH", headers: auth, body: JSON.stringify({ checked: { "l:0": true }, title: "Perle d'Or", contactPhone: " 97000000 " }) });
  assert.equal(patched.body.title, "Perle d'Or");
  assert.equal(patched.body.contactPhone, "97000000");
  assert.ok(patched.body.progress > 30);

  // slogan choisi parmi les propositions : il passe en premier, la boutique le montre, et
  // « Autres noms » (même module) ne le remplace pas
  const lines: string[] = created.body.modules.names.taglines;
  const chosen = await call(path, { method: "PATCH", headers: auth, body: JSON.stringify({ tagline: lines[2] }) });
  assert.deepEqual(chosen.body.modules.names.taglines, [lines[2], lines[0], lines[1]]);
  assert.equal((await call(`/public/${created.body.link}`)).body.tagline, lines[2]);
  assert.equal((await call(path, { method: "PATCH", headers: auth, body: JSON.stringify({ tagline: "Un slogan jamais proposé" }) })).status, 400);
  const renamed = await call(`${path}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "names" }) });
  assert.equal(renamed.body.modules.names.taglines[0], lines[2]);
  assert.equal(renamed.body.modules.names.taglines.length, 3);
  const before = renamed.body.history.length;

  // assistant
  const asked = await call(`${path}/ask`, { method: "POST", headers: auth, body: JSON.stringify({ message: "je préfère du bordeaux" }) });
  assert.equal(asked.status, 200);
  assert.equal(asked.body.project.palette, "bordeaux");

  // opérations directes, sans modèle
  const ops = await call(`${path}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "setPalette", value: "sauge" }] }) });
  assert.equal(ops.body.palette, "sauge");
  assert.equal((await call(`${path}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "supprimeTout" }] }) })).status, 400);

  // historique et restauration : annuler une régénération ou une opération
  assert.equal(ops.body.history.length, before + 2, "l'assistant, puis la palette");
  assert.equal(ops.body.history[0].snapshot.palette, "bordeaux", "l'instantané garde la palette d'avant le changement");
  const regen = await call(`${path}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "strategy" }) });
  assert.equal(regen.status, 200);
  assert.match(regen.body.history[0].label, /Avant régénération : strategy/);
  assert.deepEqual(regen.body.history[0].snapshot.modules.strategy, ops.body.modules.strategy);

  const restored = await call(`${path}/restore`, { method: "POST", headers: auth, body: JSON.stringify({ versionId: ops.body.history[0].id }) });
  assert.equal(restored.status, 200);
  assert.equal(restored.body.palette, "bordeaux", "restaurer remet la palette d'avant l'opération");
  assert.equal(restored.body.history.length, before + 3, "restaurer une version n'en crée pas une nouvelle");
  assert.equal((await call(`${path}/restore`, { method: "POST", headers: auth, body: JSON.stringify({ versionId: "inconnu" }) })).status, 404);

  // Les coûts de toutes les utilisatrices sont réservés à l'opératrice.
  assert.equal((await call("/projects/_usage/recent", { headers: auth })).status, 403);
  assert.equal((await call(path, { method: "DELETE", headers: auth })).status, 204);
});

test("un projet d'un ancien studio n'est plus ni listé, ni ouvert, ni compté, ni public", async (t) => {
  openForAll(t);
  await start();
  t.after(stop);
  const reg = await signup({ email: "ancienne@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  const brand = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND }) });
  const kept = (await store.getProject(brand.body.id))!;
  await store.saveProject({ ...kept, id: "vieux-event", studio: "event" as any, link: "i/vieille-fete-0123456789" });

  assert.deepEqual((await call("/projects", { headers: auth })).body.map((p: any) => p.id), [brand.body.id]);
  assert.equal((await call("/projects/vieux-event", { headers: auth })).status, 404);
  assert.equal((await call("/public/i/vieille-fete-0123456789")).status, 404);
  assert.equal((await store.listAccounts()).find((u) => u.email === "ancienne@example.com")!.projects, 1);
});

test("la création en flux envoie un événement par module, puis un événement final", async (t) => {
  openForAll(t);
  await start();
  t.after(stop);

  const reg = await signup({ email: "flux@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const res = await fetch(base() + "/projects/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth },
    body: JSON.stringify({ text: BRAND }),
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /ndjson/);

  const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines[0].type, "project");
  assert.ok(lines[0].project.id);

  const moduleEvents = lines.filter((l) => l.type === "module");
  assert.equal(moduleEvents.length, 8, "un événement par module, plus un pour les photos");

  const last = lines[lines.length - 1];
  assert.equal(last.type, "done");
  const seen = moduleEvents.map((e) => e.name).sort();
  assert.deepEqual(seen, ["images", "launch", "names", "packaging", "products", "social", "strategy", "visual"].sort());
  assert.deepEqual(last.project.modules.images, { packaging: null, product: null, social: null, brand: null }, "aucun fournisseur d'images branché : chaque photo prévue est à null, l'interface propose de la régénérer");

  // le projet est sauvegardé au fil de l'eau, pas seulement à la fin
  const fetched = await call(`/projects/${last.project.id}`, { headers: auth });
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.modules.names.names.length, 3);
});

test("la limite de débit protège les routes qui coûtent de l'argent", async (t) => {
  await start();
  t.after(stop);
  const reg = await signup({ email: "limite@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  let blocked = false;
  for (let i = 0; i < 14; i++) {
    const r = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: BRAND }) });
    if (r.status === 429) { blocked = true; break; }
  }
  assert.equal(blocked, true);
});
