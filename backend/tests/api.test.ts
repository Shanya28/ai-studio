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

test("parcours complet : compte, projet, RSVP public, assistant", async (t) => {
  await start();
  t.after(stop);

  const health = await call("/health");
  assert.equal(health.body.ok, true);

  const reg = await signup({ email: "shanya@example.com", password: "motdepasse1", name: "Shanya" });
  assert.equal(reg.status, 201);
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const dup = await signup({ email: "shanya@example.com", password: "motdepasse1" });
  assert.equal(dup.status, 409);

  const weak = await signup({ email: "a@b.co", password: "court" });
  assert.equal(weak.status, 400);

  const anon = await call("/projects");
  assert.equal(anon.status, 401);

  const created = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA" }),
  });
  assert.equal(created.status, 201);
  const id = created.body.id;
  assert.equal(created.body.modules.budget.total, 150_000);

  const list = await call("/projects", { headers: auth });
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].id, id);

  // le projet d'une autre personne reste invisible
  const other = await signup({ email: "autre@example.com", password: "motdepasse1" });
  const stolen = await call(`/projects/${id}`, { headers: { Authorization: `Bearer ${other.body.token}` } });
  assert.equal(stolen.status, 404);

  // page publique, sans compte
  const slug = created.body.link.replace("i/", "");
  const page = await call(`/public/i/${slug}`);
  assert.equal(page.status, 200);
  assert.equal(page.body.title, created.body.title);

  const rsvp = await call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify({ name: "Awa", status: "Vient" }) });
  assert.equal(rsvp.status, 201);
  const again = await call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify({ name: "awa", status: "Peut-être" }) });
  assert.equal(again.status, 201);

  const reloaded = await call(`/projects/${id}`, { headers: auth });
  assert.equal(reloaded.body.guestList.length, 1, "une invitée qui répond deux fois ne compte qu'une fois");
  assert.equal(reloaded.body.guestList[0].status, "Peut-être");
  assert.equal(reloaded.body.progress, 35, "les premières réponses font avancer le projet");

  // édition manuelle
  const patched = await call(`/projects/${id}`, {
    method: "PATCH", headers: auth,
    body: JSON.stringify({ checked: { "c:0": true }, title: "Mes 20 ans 🎂" }),
  });
  assert.equal(patched.body.title, "Mes 20 ans 🎂");
  assert.ok(patched.body.progress > 35);

  // date, heure et lieu : non exposés à la création par le modèle, modifiables seulement ici
  const toMin = (t: string) => { const [h, mn] = t.split(":").map(Number); return h! * 60 + mn!; };
  const before: { time: string }[] = created.body.modules.timeline;
  const rescheduled = await call(`/projects/${id}`, {
    method: "PATCH", headers: auth,
    body: JSON.stringify({ date: "2026-12-24", time: "20:00", place: "Nouvelle salle" }),
  });
  assert.equal(rescheduled.body.date, "2026-12-24");
  assert.equal(rescheduled.body.time, "20:00");
  assert.equal(rescheduled.body.place, "Nouvelle salle");
  const after: { time: string }[] = rescheduled.body.modules.timeline;
  assert.equal(after.length, before.length);
  const diff = ((toMin(after[0]!.time) - toMin(before[0]!.time)) + 1440) % 1440;
  for (let i = 0; i < after.length; i++)
    assert.equal(((toMin(after[i]!.time) - toMin(before[i]!.time)) + 1440) % 1440, diff, "chaque étape du planning se décale du même écart quand l'heure de début change");

  const badTime = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ time: "25:99" }) });
  assert.equal(badTime.status, 400);

  // assistant
  const asked = await call(`/projects/${id}/ask`, { method: "POST", headers: auth, body: JSON.stringify({ message: "je n'ai que 100 000 FCFA" }) });
  assert.equal(asked.status, 200);
  assert.equal(asked.body.project.budget, 100_000);
  assert.equal(asked.body.project.modules.budget.lines.reduce((s: number, l: any) => s + l.est, 0), 100_000);

  // opérations directes, sans modèle
  const ops = await call(`/projects/${id}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "setPalette", value: "sauge" }] }) });
  assert.equal(ops.body.palette, "sauge");

  const bad = await call(`/projects/${id}/ops`, { method: "POST", headers: auth, body: JSON.stringify({ ops: [{ op: "supprimeTout" }] }) });
  assert.equal(bad.status, 400);

  // historique et restauration : annuler une régénération ou une opération
  // (2 entrées à ce stade : l'assistant a déjà déclenché setBudget plus haut, en plus de ce setPalette)
  assert.equal(ops.body.history.length, 2);
  assert.equal(ops.body.history[0].snapshot.palette, created.body.palette, "l'instantané garde la palette d'avant le changement");
  assert.equal(created.body.palette, "rose-argent");

  const themeBefore = ops.body.modules.theme;
  const regen = await call(`/projects/${id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "theme" }) });
  assert.equal(regen.status, 200);
  assert.equal(regen.body.history.length, 3, "au plus 5 versions, la plus récente en tête");
  assert.match(regen.body.history[0].label, /Avant régénération : theme/);
  assert.deepEqual(regen.body.history[0].snapshot.modules.theme, themeBefore);

  const restored = await call(`/projects/${id}/restore`, { method: "POST", headers: auth, body: JSON.stringify({ versionId: ops.body.history[0].id }) });
  assert.equal(restored.status, 200);
  assert.equal(restored.body.palette, created.body.palette, "restaurer remet la palette d'avant l'opération");
  assert.equal(restored.body.history.length, 3, "restaurer une version n'en crée pas une nouvelle");

  const restoreMissing = await call(`/projects/${id}/restore`, { method: "POST", headers: auth, body: JSON.stringify({ versionId: "inconnu" }) });
  assert.equal(restoreMissing.status, 404);

  // Les coûts de toutes les utilisatrices sont réservés à l'opératrice.
  const usage = await call("/projects/_usage/recent", { headers: auth });
  assert.equal(usage.status, 403);

  const gone = await call(`/projects/${id}`, { method: "DELETE", headers: auth });
  assert.equal(gone.status, 204);
});

test("la création en flux envoie un événement par module, puis un événement final", async (t) => {
  await start();
  t.after(stop);

  const reg = await signup({ email: "flux@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const res = await fetch(base() + "/projects/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth },
    body: JSON.stringify({ text: "mon anniversaire des 20 ans, 15 personnes, rose et argent, budget 150 000 FCFA" }),
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /ndjson/);

  const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines[0].type, "project");
  assert.ok(lines[0].project.id);

  const moduleEvents = lines.filter((l) => l.type === "module");
  assert.equal(moduleEvents.length, 12, "un événement par module du studio event, plus un pour les photos");

  const last = lines[lines.length - 1];
  assert.equal(last.type, "done");
  const seen = moduleEvents.map((e) => e.name).sort();
  assert.deepEqual(seen, ["activities", "budgetSplit", "checklist", "food", "invitation", "mood", "images", "messages", "playlist", "schedule", "shopping", "theme"].sort());
  assert.deepEqual(last.project.modules.images, { mood0: null, mood1: null, mood2: null, mood3: null, invitation: null }, "aucun fournisseur d'images branché : chaque photo prévue est à null, l'interface propose de la régénérer");

  // le projet est sauvegardé au fil de l'eau, pas seulement à la fin
  const fetched = await call(`/projects/${last.project.id}`, { headers: auth });
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.modules.budget.total, 150_000);
});

/** PNG minimal, comme dans imageInput.test.ts : seul l'en-tête IHDR est lu. */
function photoUri(width = 400, height = 400): string {
  const b = Buffer.alloc(24);
  b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(13, 8);
  b.write("IHDR", 12, "ascii"); b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  return `data:image/png;base64,${b.toString("base64")}`;
}

test("la photo de main s'ajoute à un projet existant, refusée avec sa raison si elle est hors clous", async (t) => {
  await start();
  t.after(stop);

  const reg = await signup({ email: "main@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };

  const created = await call("/projects", {
    method: "POST", headers: auth,
    body: JSON.stringify({ text: "un nail art doré pour un mariage", overrides: { studio: "beauty", beautyFocus: ["ongles"], onglesForme: "amande" } }),
  });
  assert.equal(created.status, 201);
  const id = created.body.id;
  assert.equal(created.body.onglesPhoto, null);
  // Sans fournisseur d'images branché, les photos prévues existent à null : elles doivent
  // disparaître quand la photo de main arrive, pour être refaites sur ses ongles à elle.
  assert.deepEqual(Object.keys(created.body.modules.images).sort(), ["look", "nail0", "nail1"]);

  const trop = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ onglesPhoto: photoUri(1200, 1600) }) });
  assert.equal(trop.status, 400);
  assert.match(trop.body.error, /Photo trop grande \(1200×1600/, "la raison exacte, pas « Requête invalide »");

  const pasUnePhoto = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ onglesPhoto: "https://exemple.com/main.jpg" }) });
  assert.equal(pasUnePhoto.status, 400);
  assert.match(pasUnePhoto.body.error, /JPEG ou PNG/);

  const photo = photoUri();
  const ok = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ onglesPhoto: photo }) });
  assert.equal(ok.status, 200);
  // La photo revient en adresse signée (http/imageLinks.ts), qui sert exactement ses octets.
  assert.match(ok.body.onglesPhoto, /^\/img\/[^/]+\/in-onglesPhoto-[0-9a-f]{16}\?s=[0-9a-f]{32}$/);
  const served = await fetch(base() + ok.body.onglesPhoto);
  assert.equal(served.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), Buffer.from(photo.split(",")[1]!, "base64"));
  assert.equal((await fetch(base() + ok.body.onglesPhoto.replace(/s=[0-9a-f]/, "s=x"))).status, 404, "signature fausse refusée");
  assert.deepEqual(Object.keys(ok.body.modules.images), ["look"], "les photos d'ongles génériques sont retirées, le portrait maquillage reste");

  // Régénérer une photo d'ongles la reprend : sans clé Gemini elle revient à
  // null, mais la clé est bien de nouveau prévue au plan, donc la photo a bien été demandée.
  const again = await call(`/projects/${id}/regenerate`, { method: "POST", headers: auth, body: JSON.stringify({ module: "image:nail0" }) });
  assert.equal(again.status, 200);
  assert.equal(again.body.modules.images.nail0, null);

  // Retirer la photo : le projet reste valide, les photos d'ongles repartent génériques.
  const retire = await call(`/projects/${id}`, { method: "PATCH", headers: auth, body: JSON.stringify({ onglesPhoto: null }) });
  assert.equal(retire.status, 200);
  assert.equal(retire.body.onglesPhoto, null);
  assert.deepEqual(Object.keys(retire.body.modules.images), ["look"]);
});

test("la limite de débit protège les routes qui coûtent de l'argent", async (t) => {
  await start();
  t.after(stop);
  const reg = await signup({ email: "limite@example.com", password: "motdepasse1" });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  let blocked = false;
  for (let i = 0; i < 14; i++) {
    const r = await call("/projects", { method: "POST", headers: auth, body: JSON.stringify({ text: "anniversaire 10 personnes budget 80 000 FCFA" }) });
    if (r.status === 429) { blocked = true; break; }
  }
  assert.equal(blocked, true);
});
