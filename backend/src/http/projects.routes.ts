import { Router, type NextFunction, type Response } from "express";
import { productKey, keepPhotosOf, MAX_PRODUCT_PHOTOS } from "../domain/productPhotos.js";
import { COVER_LIMITS, SHOP_LOOKS, patchShop } from "../domain/shop.js";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, rateLimit, requireAdmin, type AuthedRequest } from "./middleware.js";
import { createProject, createProjectStreaming, regenerate, ask, applyOps, derive, restoreVersion, ensureLink } from "../ai/orchestrator.js";
import { PatchOpSchema } from "../ai/schemas.js";
import { checkPhoto } from "../domain/imageInput.js";
import { getUsage, onUsage, AiError, tagUsage } from "../ai/client.js";
import { accessFor, presentProject, serveProject, requireUnlocked } from "../billing/index.js";
import type { ProjectAccess } from "../domain/billing.js";
import { maybeGrantReferral } from "../billing/referral.js";

export const projectRoutes = Router();
projectRoutes.use(auth);

/** Chaque appel modèle atterrit ici pour être écrit dans ai_calls (no-op en mémoire).
 * Câblé côté route plutôt que dans ai/client.ts ou l'orchestrateur pour ne pas leur faire
 * connaître le store ; un échec d'écriture est journalisé mais ne remonte jamais à l'appelant. */
onUsage((row) => {
  store.recordAiCall(row).catch((err) => console.error("Écriture ai_calls échouée :", err));
});

/** Un premier projet d'une filleule peut compléter le parrainage de sa marraine. Sans attendre
    et sans jamais faire échouer la création : c'est un à-côté. */
function creditReferrer(userId: string) {
  store.findUserById(userId)
    .then((u) => (u?.referredBy ? maybeGrantReferral(u.referredBy) : undefined))
    .catch((err) => console.error("Parrainage non vérifié :", err));
}

/** Les routes qui appellent le modèle sont limitées plus sévèrement que les autres. */
const aiLimit = rateLimit(12, 60 * 60 * 1000);
/** Bien au-delà de toutes les cases d'un vrai projet (plan de lancement). */
const MAX_CHECKED = 2000;
const writeLimit = rateLimit(120, 60 * 1000);

/** Opérations qui relancent Gemini (texte ou photos, voir applyOps) : régénérer un module,
    changer de palette (toutes les photos sont refaites), retitrer une marque (logo, packaging).
    Sans ça, /ops servait de porte dérobée à 120 générations par minute, hors aiLimit. */
const COSTLY_OPS = new Set(["regenerate", "setPalette", "setTitle"]);
const aiOpsLimit = (req: AuthedRequest, res: Response, next: NextFunction) =>
  Array.isArray(req.body?.ops) && req.body.ops.some((o: any) => COSTLY_OPS.has(o?.op)) ? aiLimit(req, res, next) : next();

projectRoutes.get("/", asyncRoute(async (req: AuthedRequest, res) => {
  const list = await store.listProjects(req.userId!);
  res.json(list.map((p) => ({
    id: p.id, studio: p.studio, title: p.title, palette: p.palette, progress: (p as any).progress ?? 30,
    link: p.link, updatedAt: p.updatedAt, failed: p.failed,
  })));
}));

projectRoutes.post("/", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { text, overrides } = z.object({
    text: z.string().min(10, "Écris une phrase pour que je comprenne ton projet").max(1200),
    overrides: z.record(z.unknown()).optional(),
  }).parse(req.body);
  const project = await createProject(req.userId!, text, overrides);
  await store.saveProject(project);
  creditReferrer(req.userId!);
  res.status(201).json(await serveProject(req.userId!, project));
}));

/** Même création, mais diffusée module par module en NDJSON, pour que l'animation de
 * génération suive les arrivées réelles au lieu d'attendre la réponse complète. */
projectRoutes.post("/stream", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { text, overrides } = z.object({
    text: z.string().min(10, "Écris une phrase pour que je comprenne ton projet").max(1200),
    overrides: z.record(z.unknown()).optional(),
  }).parse(req.body);

  let started = false;
  const write = (evt: unknown) => {
    if (!started) {
      res.setHeader("Content-Type", "application/x-ndjson");
      res.setHeader("Cache-Control", "no-cache");
      started = true;
    }
    res.write(JSON.stringify(evt) + "\n");
  };

  try {
    // L'accès se calcule une fois, dès que le projet existe : chaque évènement part déjà
    // expurgé si la marque est verrouillée, le texte complet n'atteint jamais le réseau.
    let access: ProjectAccess | null = null;
    await createProjectStreaming(req.userId!, text, overrides, async (evt) => {
      await store.saveProject(evt.project);
      if (!access) creditReferrer(req.userId!);
      access ??= await accessFor(req.userId!, evt.project);
      write({ ...evt, project: presentProject(evt.project, access) });
    });
  } catch (err) {
    const message = err instanceof AiError ? err.message : "La génération a échoué";
    const pourUtilisatrice = err instanceof AiError && err.forUser ? true : undefined;
    if (!started) { res.status(502).json({ error: message, pourUtilisatrice }); return; }
    write({ type: "error", message, pourUtilisatrice });
  }
  res.end();
}));

projectRoutes.get("/:id", asyncRoute(async (req: AuthedRequest, res) => {
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  // Marques créées avant que leur vitrine ait un lien : il est posé à la première ouverture.
  if (ensureLink(p)) await store.saveProject(p);
  res.json(await serveProject(req.userId!, p));
}));

projectRoutes.delete("/:id", asyncRoute(async (req: AuthedRequest, res) => {
  const ok = await store.deleteProject(req.params.id!, req.userId!);
  res.status(ok ? 204 : 404).end();
}));

/** Édition manuelle : cases cochées, notes, produits et prix, photos des produits. */
projectRoutes.patch("/:id", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const body = z.object({
    checked: z.record(z.string().max(80), z.boolean()).optional(),
    title: z.string().min(2).max(60).optional(),
    place: z.string().max(120).optional(),
    /** Son slogan, proposé par Wura ou écrit par elle : il passe en premier, c'est lui que
        lisent la boutique, le message WhatsApp et l'image de statut (taglines[0]). */
    tagline: z.string().max(60).optional(),
    /** Sa présentation, en haut de la boutique et dans sa bio Instagram. */
    bio: z.string().max(300).optional(),
    /** Notes du Creative Board : jamais générées par le modèle, l'utilisatrice écrit et
        déplace elle-même, le client renvoie le tableau complet. */
    notes: z.array(z.object({
      id: z.string().min(1).max(40),
      text: z.string().max(280),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      color: z.string().max(20),
    })).max(30).optional(),
    contactPhone: z.string().max(40).nullable().optional(),
    /** La photo d'un produit de la boutique (son nom tel qu'affiché), ou null pour la retirer. Zod
        borne seulement la longueur : le vrai contrôle est fait plus bas, à la main, parce qu'une
        erreur Zod sort en « Requête invalide » et qu'elle doit lire pourquoi sa photo est refusée. */
    productPhoto: z.object({ name: z.string().min(1).max(60), photo: z.string().max(400_000).nullable() }).optional(),
    /** Réglages de sa boutique (domain/shop.ts) : seuls les champs envoyés changent. */
    shop: z.object({
      look: z.enum(SHOP_LOOKS).optional(),
      notice: z.string().max(90).optional(),
      delivery: z.string().max(200).optional(),
      payment: z.string().max(200).optional(),
      instagram: z.string().max(120).optional(),
      tiktok: z.string().max(120).optional(),
    }).optional(),
    /** Sa photo de couverture, ou null pour la retirer. Contrôlée à la main, comme productPhoto. */
    shopCover: z.string().max(400_000).nullable().optional(),
    brandProducts: z.array(z.object({
      name: z.string().min(1).max(60),
      price: z.number().int().min(100).max(10_000_000),
      note: z.string().max(160).optional(),
      soldOut: z.boolean().optional(),
    })).min(1).max(30).optional(),
  }).parse(req.body);
  if (body.productPhoto?.photo) {
    const photo = checkPhoto(body.productPhoto.photo);
    if (!photo.ok) return res.status(400).json({ error: photo.reason, pourUtilisatrice: true });
  }
  if (body.shopCover) {
    const cover = checkPhoto(body.shopCover, COVER_LIMITS);
    if (!cover.ok) return res.status(400).json({ error: cover.reason, pourUtilisatrice: true });
  }
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  if (body.shop) {
    // Avant toute écriture : en mémoire, p est l'objet stocké lui-même.
    const out = patchShop(p.shop, body.shop);
    if (!out.ok) return res.status(400).json({ error: out.reason, pourUtilisatrice: true });
    p.shop = out.shop;
  }
  if (body.shopCover !== undefined) {
    const { cover: _old, ...rest } = p.shop ?? {};
    p.shop = body.shopCover ? { ...rest, cover: body.shopCover.trim() } : rest;
  }
  if (body.checked) {
    // Une case décochée n'a rien à garder ; au-delà du plafond, le projet ne grossit plus.
    // Calculé à part avant d'écrire : en mémoire, p est l'objet stocké lui-même.
    const merged: Record<string, boolean> = { ...p.checked, ...body.checked };
    for (const [k, v] of Object.entries(merged)) if (!v) delete merged[k];
    if (Object.keys(merged).length > MAX_CHECKED) return res.status(400).json({ error: "Trop de cases cochées sur ce projet", pourUtilisatrice: true });
    p.checked = merged;
  }
  if (body.title) {
    p.title = body.title;
    // Le logo porte le nom écrit dans l'image : changé, il est à refaire.
    if (p.modules.images?.logo !== undefined) delete p.modules.images.logo;
  }
  if (body.tagline !== undefined) {
    const line = body.tagline.trim(), lines: string[] = p.modules.names?.taglines ?? [];
    if (!line) return res.status(400).json({ error: "Écris ton slogan", pourUtilisatrice: true });
    if (!p.modules.names) return res.status(400).json({ error: "Crée d'abord tes propositions de noms", pourUtilisatrice: true });
    p.modules.names.taglines = [line, ...lines.filter((t) => t !== line)].slice(0, 4);
  }
  if (body.bio !== undefined) {
    if (!p.modules.social) return res.status(400).json({ error: "Crée d'abord ton contenu Instagram", pourUtilisatrice: true });
    p.modules.social = { ...p.modules.social, bio: body.bio.trim(), bioOwn: true };
  }
  if (body.place !== undefined) p.place = body.place || null;
  if (body.notes) p.notes = body.notes;
  if (body.productPhoto) {
    const names = (p.modules.products?.products ?? []).map((x: { name: string }) => productKey(x.name));
    const key = productKey(body.productPhoto.name);
    if (!names.includes(key)) return res.status(400).json({ error: "Ce produit n'est pas dans ta collection", pourUtilisatrice: true });
    const photos = { ...(p.productPhotos ?? {}) };
    if (body.productPhoto.photo) photos[key] = body.productPhoto.photo.trim(); else delete photos[key];
    if (Object.keys(photos).length > MAX_PRODUCT_PHOTOS) return res.status(400).json({ error: "Trop de photos produits", pourUtilisatrice: true });
    p.productPhotos = photos;
  }
  if (body.brandProducts) {
    p.productPhotos = keepPhotosOf(p.productPhotos, body.brandProducts.map((b) => b.name),
      (p.modules.products?.products ?? []).map((x: { name: string }) => x.name));
    p.modules.products = {
      products: body.brandProducts.map((b) => ({
        name: b.name.trim(),
        price: Math.round(b.price / 100) * 100,
        note: b.note?.trim() || "",
        ...(b.soldOut ? { soldOut: true } : {}),
      })),
    };
  }
  if (body.contactPhone !== undefined) p.contactPhone = body.contactPhone ? body.contactPhone.trim() : null;
  derive(p);
  await store.saveProject(p);
  res.json(presentProject(p, access));
}));

/** L'assistant contextuel : une phrase entre, des opérations appliquées sortent. */
projectRoutes.post("/:id/ask", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { message } = z.object({ message: z.string().min(2).max(500) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  const out = await ask(p, message);
  await store.saveProject(p);
  res.json({ reply: out.reply, focus: out.focus, ops: out.ops, project: presentProject(p, access) });
}));

/** Application directe d'opérations, sans passer par le modèle (boutons de l'interface). */
projectRoutes.post("/:id/ops", writeLimit, aiOpsLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { ops } = z.object({ ops: z.array(PatchOpSchema).max(6) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  await applyOps(p, ops);
  await store.saveProject(p);
  res.json(presentProject(p, access));
}));

/** Régénérer un module texte ou une photo (module "image:<clé>") : réservé à un projet
    débloqué, sinon 402 PROJECT_LOCKED (voir billing/access.ts). Pas de compteur : la limite de
    débit aiLimit borne déjà l'usage, et un projet payé se retravaille à volonté. */
projectRoutes.post("/:id/regenerate", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { module } = z.object({ module: z.string().min(2).max(30) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  await regenerate(p, module);
  await store.saveProject(p);
  res.json(presentProject(p, access));
}));

/** Restaure une version conservée dans l'historique du projet (5 dernières, voir orchestrator.ts). */
projectRoutes.post("/:id/restore", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { versionId } = z.object({ versionId: z.string().min(1) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  try {
    restoreVersion(p, versionId);
  } catch {
    return res.status(404).json({ error: "Version introuvable" });
  }
  await store.saveProject(p);
  res.json(presentProject(p, access));
}));

/** Coûts et appels de TOUTES les utilisatrices (userId compris) : réservé à l'opératrice. */
projectRoutes.get("/_usage/recent", requireAdmin, asyncRoute(async (_req, res) => {
  const rows = getUsage();
  res.json({
    calls: rows.length,
    costUsd: Number(rows.reduce((s, r) => s + r.costUsd, 0).toFixed(4)),
    avgMs: rows.length ? Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length) : 0,
    repairRate: rows.length ? Number((rows.filter((r) => r.repaired).length / rows.length).toFixed(2)) : 0,
    rows: rows.slice(-25),
  });
}));
