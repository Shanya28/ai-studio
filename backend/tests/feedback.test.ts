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

  const own = await call("/projects", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });
  const foreign = await call("/projects", { method: "POST", headers: bearer(autre.body.token), body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });

  const sent = await call("/feedback", { method: "POST", headers: bearer(testeuse.body.token), body: JSON.stringify({
    kind: "bloque", message: "Je ne trouve pas le bouton Partager", mission: "B1", step: 4, view: "project", projectId: own.body.id,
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
  assert.equal(bloque.studio, "brand");
  assert.equal(bloque.step, 4);
  assert.equal(bloque.mission, "B1");
  assert.equal(idee.mission, null);
  assert.equal(bloque.status, "nouveau");
  assert.ok(bloque.screenshot.startsWith("data:image/png"));

  assert.equal((await call(`/admin/retours/${bloque.id}/statut`, { method: "POST", headers: bearer(admin.body.token), body: JSON.stringify({ status: "traite" }) })).status, 200);
  assert.equal((await call("/admin/retours/inconnu/statut", { method: "POST", headers: bearer(admin.body.token), body: JSON.stringify({ status: "traite" }) })).status, 404);
  const after = await call("/admin/retours", { headers: bearer(admin.body.token) });
  assert.equal(after.body.find((f: any) => f.id === bloque.id).status, "traite");

  // Avancement : le code et les étapes cochées, rangés dans ses préférences.
  await call("/auth/me/prefs", { method: "PUT", headers: bearer(testeuse.body.token), body: JSON.stringify({ mission: "B1", missionDone: [1, 2, "x"] }) });
  assert.equal((await call("/admin/testeuses", { headers: bearer(testeuse.body.token) })).status, 403);
  const testers = await call("/admin/testeuses", { headers: bearer(admin.body.token) });
  assert.deepEqual(testers.body, [{ email: "testeuse@example.com", mission: "B1", done: [1, 2] }]);

  const overview = await call("/admin/apercu", { headers: bearer(admin.body.token) });
  assert.equal(overview.status, 200);
  assert.equal(overview.body.users, 3);
  assert.equal(overview.body.projects, 2);
  assert.equal(overview.body.feedbackNew, 1);
  assert.equal(overview.body.feedbackTotal, 2);
  assert.equal((await call("/admin/apercu", { headers: bearer(testeuse.body.token) })).status, 403);

  // Supprimer son compte supprime ses retours.
  await call("/auth/me", { method: "DELETE", headers: bearer(testeuse.body.token), body: JSON.stringify({ password: "motdepasse1" }) });
  assert.equal((await call("/admin/retours", { headers: bearer(admin.body.token) })).body.length, 0);
});

test("vitrine : une vraie photo par produit, servie à son adresse, retirée avec le produit", async (t) => {
  process.env.LAUNCH_FREE = "true"; // une marque complète, comme pendant le lancement gratuit
  await start(); t.after(async () => { await stop(); delete process.env.LAUNCH_FREE; });
  const c = await signup({ email: "createrice@example.com", password: "motdepasse1" });
  const H = bearer(c.body.token);
  const b = await call("/projects", { method: "POST", headers: H, body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });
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

test("boutique : allure, infos et couverture réglées par la créatrice, vues par ses clientes", async (t) => {
  process.env.LAUNCH_FREE = "true";
  await start(); t.after(async () => { await stop(); delete process.env.LAUNCH_FREE; });
  const c = await signup({ email: "vitrine@example.com", password: "motdepasse1" });
  const H = bearer(c.body.token);
  const b = await call("/projects", { method: "POST", headers: H, body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });
  const patch = (body: unknown) => call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify(body) });

  assert.equal((await patch({ shop: { look: "inventee" } })).status, 400);
  const bad = await patch({ shop: { look: "photo", instagram: "javascript:alert(1)" } });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /Instagram/);
  assert.equal((await patch({ shopCover: pngUri(3000, 3000) })).status, 400, "trop grande");

  await patch({ shop: { look: "photo", notice: "Livraison offerte", instagram: "https://instagram.com/bougies.awa/" } });
  const up = await patch({ shopCover: pngUri(1000, 1000) });
  assert.match(up.body.shop.cover, /^\/img\/.+\/cover-[0-9a-f]{16}\?s=/, "jamais l'URI data dans la réponse");
  assert.equal((await fetch(base() + up.body.shop.cover)).status, 200);

  const pub = await call(`/public/${b.body.link}`);
  assert.deepEqual(pub.body.shop, { look: "photo", notice: "Livraison offerte", instagram: "bougies.awa", cover: up.body.shop.cover });

  const off = await patch({ shopCover: null });
  assert.equal(off.body.shop.cover, undefined);
  assert.equal(off.body.shop.look, "photo", "retirer la photo ne touche pas au reste");
  assert.equal((await fetch(base() + up.body.shop.cover)).status, 404);
});

test("boutique : ses propres textes, une pièce épuisée, un lien qui suit le nom et son aperçu WhatsApp", async (t) => {
  process.env.LAUNCH_FREE = "true";
  await start(); t.after(async () => { await stop(); delete process.env.LAUNCH_FREE; });
  const c = await signup({ email: "apercu@example.com", password: "motdepasse1" });
  const H = bearer(c.body.token);
  const b = await call("/projects", { method: "POST", headers: H, body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });
  const patch = (body: unknown) => call(`/projects/${b.body.id}`, { method: "PATCH", headers: H, body: JSON.stringify(body) });

  const own = await patch({ tagline: "  Ma lumière à moi ", bio: "Livraison à Cotonou seulement" });
  assert.equal(own.body.modules.names.taglines[0], "Ma lumière à moi");
  const regen = await call(`/projects/${b.body.id}/regenerate`, { method: "POST", headers: H, body: JSON.stringify({ module: "social" }) });
  assert.equal(regen.body.modules.social.bio, "Livraison à Cotonou seulement", "« Autres légendes » ne touche pas à sa bio");

  const list = b.body.modules.products.products;
  await patch({ brandProducts: list.map((x: any, i: number) => ({ name: x.name, price: x.price, note: i ? x.note : "Ma description", soldOut: i === 0 })) });
  const renamed = await patch({ title: "Éclat <b>d'Awa</b>" });
  assert.match(renamed.body.link, /^i\/eclat-b-d-awa-b-[0-9a-f]{10}$/);
  const pub = await call(`/public/${b.body.link}`);
  assert.equal(pub.status, 200, "le lien envoyé avant le changement de nom marche encore");
  assert.deepEqual([pub.body.products[0].soldOut, pub.body.products[0].note, pub.body.products[1].soldOut], [true, "Ma description", undefined]);
  assert.equal(pub.body.bio, "Livraison à Cotonou seulement");

  await patch({ shopCover: pngUri(1000, 1000) });
  const page = await fetch(`${base()}/b/${renamed.body.link.slice(2)}`), text = await page.text();
  assert.equal(page.status, 200);
  assert.match(text, /og:title" content="Éclat &#60;b&#62;d&#39;Awa/, "le nom est échappé");
  assert.match(text, /og:description" content="Ma lumière à moi"/);
  assert.match(text, /og:image" content="http[^"]+\/img\/[^"]+cover-/);
  assert.equal(/wura/i.test(text.replace(/https?:[^"]+/g, "")), false, "sa marque, pas Wura");
  assert.equal((await fetch(`${base()}/b/inconnue-0123456789`)).status, 404);
});

test("aperçu admin : signaux d'intérêt (revenues, parrainées)", async (t) => {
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

  await call("/projects", { method: "POST", headers: bearer(orga.body.token), body: JSON.stringify({ text: "je lance ma marque de bougies parfumées à Cotonou" }) });
  const res0 = await call("/admin/apercu", { headers: bearer(admin.body.token) });
  assert.equal(res0.status, 200, JSON.stringify(res0.body));
  const before = res0.body;
  // Tout s'est passé le même jour : personne n'est encore « revenue ».
  assert.equal(before.returnedUsers, base0.returnedUsers);
  assert.equal(before.referredUsers, base0.referredUsers + 1);
});
