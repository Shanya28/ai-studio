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

/** PNG minimal : signature + IHDR (le validateur ne lit que l'en-tête). */
function pngUri(width: number, height: number): string {
  const head = Buffer.alloc(24);
  head.writeUInt32BE(0x89504e47, 0);
  head.writeUInt32BE(0x0d0a1a0a, 4);
  head.writeUInt32BE(13, 8);
  head.write("IHDR", 12, "ascii");
  head.writeUInt32BE(width, 16);
  head.writeUInt32BE(height, 20);
  return `data:image/png;base64,${head.toString("base64")}`;
}

test("retour de test : envoyé par une testeuse, lu et traité par l'admin seulement", async (t) => {
  await start(); t.after(stop);
  const admin = await signup({ email: "shanyaoniloude@gmail.com", password: "motdepasse1" });
  const testeuse = await signup({ email: "testeuse@example.com", password: "motdepasse1" });
  const autre = await signup({ email: "autre@example.com", password: "motdepasse1" });

  // Le compte dit à l'appli si elle doit montrer le bouton et les liens admin.
  const me = await call("/auth/me", { headers: bearer(testeuse.body.token) });
  assert.equal(me.body.feedbackOpen, true);
  assert.equal(me.body.isAdmin, false);
  assert.equal((await call("/auth/me", { headers: bearer(admin.body.token) })).body.isAdmin, true);

  const own = await call("/projects", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const foreign = await call("/projects", { method: "POST", headers: bearer(autre.body.token), body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });

  const sent = await call("/feedback", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({
    kind: "bloque", message: "Je ne trouve pas le bouton Partager", mission: "E1", step: 4, view: "project", projectId: own.body.id,
    device: "Android 13 · 412×915", screenshot: pngUri(540, 1200),
  }) });
  assert.equal(sent.status, 201);

  // Le projet d'une autre n'est pas rattaché au retour : identifiant oublié, studio non lu.
  const withForeign = await call("/feedback", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({
    kind: "idee", message: "Une idée en passant", view: "project", projectId: foreign.body.id,
  }) });
  assert.equal(withForeign.status, 201);

  assert.equal((await call("/feedback", { method: "POST", body: JSON.stringify({ kind: "aime", message: "Super", view: "dashboard" }) })).status, 401);
  assert.equal((await call("/feedback", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({ kind: "autre", message: "Super", view: "dashboard" }) })).status, 400);
  const tooBig = await call("/feedback", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({ kind: "bizarre", message: "Capture géante", view: "dashboard", screenshot: pngUri(3000, 3000) }) });
  assert.equal(tooBig.status, 400);
  assert.match(tooBig.body.error, /trop grande/);

  assert.equal((await call("/admin/retours", { headers: bearer(testeuse.body.token) })).status, 403);
  const list = await call("/admin/retours", { headers: bearer(admin.body.token) });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  const [idee, bloque] = list.body;
  assert.equal(idee.projectId, null);
  assert.equal(idee.studio, null);
  assert.equal(bloque.userEmail, "testeuse@example.com");
  assert.equal(bloque.studio, "event");
  assert.equal(bloque.step, 4);
  assert.equal(bloque.mission, "E1");
  assert.equal(idee.mission, null);
  assert.equal(bloque.status, "nouveau");
  assert.ok(bloque.screenshot.startsWith("data:image/png"));

  assert.equal((await call(`/admin/retours/${bloque.id}/statut`, { method: "POST", headers: bearer(admin.body.token), body: JSON.stringify({ status: "traite" }) })).status, 200);
  assert.equal((await call("/admin/retours/inconnu/statut", { method: "POST", headers: bearer(admin.body.token), body: JSON.stringify({ status: "traite" }) })).status, 404);
  const after = await call("/admin/retours", { headers: bearer(admin.body.token) });
  assert.equal(after.body.find((f: any) => f.id === bloque.id).status, "traite");

  // Avancement : le code et les étapes cochées, rangés dans ses préférences.
  await call("/auth/me/prefs", { method: "PUT", headers: bearer(testeuse.body.token), body: JSON.stringify({ mission: "E1", missionDone: [1, 2, "x"] }) });
  assert.equal((await call("/admin/testeuses", { headers: bearer(testeuse.body.token) })).status, 403);
  const testers = await call("/admin/testeuses", { headers: bearer(admin.body.token) });
  assert.deepEqual(testers.body, [{ email: "testeuse@example.com", mission: "E1", done: [1, 2] }]);

  const overview = await call("/admin/apercu", { headers: bearer(admin.body.token) });
  assert.equal(overview.status, 200);
  assert.equal(overview.body.users, 3);
  assert.equal(overview.body.projects, 2);
  assert.equal(overview.body.byStudio.event, 2);
  assert.equal(overview.body.feedbackNew, 1);
  assert.equal(overview.body.feedbackTotal, 2);
  assert.equal((await call("/admin/apercu", { headers: bearer(testeuse.body.token) })).status, 403);

  // Supprimer son compte supprime ses retours.
  await call("/auth/me", { method: "DELETE", headers: bearer(testeuse.body.token), body: JSON.stringify({ password: "motdepasse1" }) });
  assert.equal((await call("/admin/retours", { headers: bearer(admin.body.token) })).body.length, 0);
});

test("réponse à une invitation : « on vient à 3 » compte trois personnes, un refus une", async (t) => {
  await start(); t.after(stop);
  const orga = await signup({ email: "orga@example.com", password: "motdepasse1" });
  const p = await call("/projects", { method: "POST", headers: bearer(orga.body.token), body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const slug = p.body.link.slice(2);
  const rsvp = (body: object) => call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify(body) });
  assert.equal((await rsvp({ name: "Awa", status: "Vient", count: 3 })).status, 201);
  assert.equal((await rsvp({ name: "Bola", status: "Ne vient pas", count: 4 })).status, 201);
  assert.equal((await rsvp({ name: "Chantal", status: "Vient", count: 50 })).status, 400, "borné à 10");
  const after = await call(`/projects/${p.body.id}`, { headers: bearer(orga.body.token) });
  assert.deepEqual(after.body.guestList.map((g: any) => [g.name, g.count]), [["Awa", 3], ["Bola", 1]]);
});

test("vitrine : une vraie photo par produit, servie à son adresse, retirée avec le produit", async (t) => {
  process.env.LAUNCH_FREE = "true"; // une marque complète, comme pendant le lancement gratuit
  await start(); t.after(async () => { await stop(); delete process.env.LAUNCH_FREE; });
  const c = await signup({ email: "createrice@example.com", password: "motdepasse1" });
  const H = bearer(c.body.token);
  await call("/projects", { method: "POST", headers: H, body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  const b = await call("/projects", { method: "POST", headers: H, body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou", overrides: { studio: "brand" } }) });
  const first = b.body.modules.products.products[0].name as string;

  assert.equal((await call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ productPhoto: { name: "Produit inventé", photo: pngUri(300, 300) } }) })).status, 400);
  assert.equal((await call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ productPhoto: { name: first, photo: pngUri(2000, 2000) } }) })).status, 400, "trop grande");
  const up = await call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ productPhoto: { name: ` ${first.toUpperCase()} `, photo: pngUri(300, 300) } }) });
  assert.equal(up.status, 200);
  const link = Object.values(up.body.productPhotos)[0] as string;
  assert.match(link, /^\/img\/.+\/pp-[0-9a-f]{12}-[0-9a-f]{16}\?s=/, "jamais l'URI data dans la réponse");
  assert.equal((await fetch(base() + link)).status, 200);

  const pub = await call(`/public/${b.body.link}`);
  assert.equal(pub.body.products[0].photo, link);
  assert.equal(pub.body.products[1].photo, null);

  // Renommé, il garde sa photo (même place dans la collection).
  const renamed = b.body.modules.products.products.map((x: any, i: number) => ({ name: i === 0 ? "Bougie Soleil" : x.name, price: x.price }));
  const afterRename = await call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ brandProducts: renamed }) });
  assert.ok(afterRename.body.productPhotos["bougie soleil"], "la photo a suivi le nouveau nom");

  // Le produit disparaît de la collection : sa photo aussi.
  const rest = renamed.slice(1);
  const edited = await call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify({ brandProducts: rest }) });
  assert.deepEqual(edited.body.productPhotos, {});
  assert.equal((await fetch(base() + (Object.values(afterRename.body.productPhotos)[0] as string))).status, 404);
});

test("aperçu admin : signaux d'intérêt (revenues, projets partagés, parrainées)", async (t) => {
  await start(); t.after(stop);
  // Le stockage en mémoire est partagé entre les tests : le compte admin peut déjà exister.
  let admin = await signup({ email: "shanyaoniloude@gmail.com", password: "motdepasse1" });
  if (admin.status !== 201) admin = await call("/auth/login", { method: "POST", body: JSON.stringify({ email: "shanyaoniloude@gmail.com", password: "motdepasse1" }) });
  const base0 = (await call("/admin/apercu", { headers: bearer(admin.body.token) })).body;
  const orga = await signup({ email: "signaux-orga@example.com", password: "motdepasse1" });
  const code = (await call("/auth/referral", { headers: bearer(orga.body.token) })).body.code;
  await signup({ email: "signaux-filleule@example.com", password: "motdepasse1", ref: code } as any);
  // Inscrite par un lien, jamais confirmée : ne compte pas.
  await call("/auth/register", { method: "POST", body: JSON.stringify({ email: "signaux-pas-confirmee@example.com", password: "motdepasse1", ref: code }) });

  const p = await call("/projects", { method: "POST", headers: bearer(orga.body.token), body: JSON.stringify({ text: "un anniversaire simple pour 10 personnes avec un petit budget" }) });
  await call("/projects", { method: "POST", headers: bearer(orga.body.token), body: JSON.stringify({ text: "une soirée entre amies pour 8 personnes" }) });
  const res0 = await call("/admin/apercu", { headers: bearer(admin.body.token) });
  assert.equal(res0.status, 200, JSON.stringify(res0.body));
  const before = res0.body;
  assert.equal(before.sharedProjects, base0.sharedProjects);
  // Tout s'est passé le même jour : personne n'est encore « revenue ».
  assert.equal(before.returnedUsers, base0.returnedUsers);
  assert.equal(before.referredUsers, base0.referredUsers + 1);

  // Une invitée répond par le lien : le projet compte comme partagé, une seule fois.
  const slug = p.body.link.slice(2);
  for (const name of ["Awa", "Bella"]) await call(`/public/i/${slug}/rsvp`, { method: "POST", body: JSON.stringify({ name, status: "Vient" }) });
  assert.equal((await call("/admin/apercu", { headers: bearer(admin.body.token) })).body.sharedProjects, base0.sharedProjects + 1);
});
