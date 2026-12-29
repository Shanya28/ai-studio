import { Router, type NextFunction, type Response } from "express";
import { productKey, keepPhotosOf, MAX_PRODUCT_PHOTOS } from "../domain/productPhotos.js";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, rateLimit, requireAdmin, type AuthedRequest } from "./middleware.js";
import { createProject, createProjectStreaming, regenerate, ask, applyOps, derive, restoreVersion, ensureLink } from "../ai/orchestrator.js";
import { PatchOpSchema } from "../ai/schemas.js";
import { checkPhoto } from "../domain/imageInput.js";
import { mergeGuests } from "../domain/guests.js";
import { parseTemps, parsePagneOverrides, parseCotisations, parseAssignees } from "../domain/ceremony.js";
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
/** Bien au-delà de toutes les cases d'un vrai projet (checklist, courses, routine, rôles). */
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
    guests: p.guests, budget: p.budget, link: p.link, updatedAt: p.updatedAt, failed: p.failed,
  })));
}));

projectRoutes.post("/", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { text, overrides } = z.object({
    text: z.string().min(10, "Écris une phrase pour que je comprenne ton projet").max(1200),
    overrides: z.record(z.unknown()).optional(),
  }).parse(req.body);
  const project = await createProject(req.userId!, text, overrides as any);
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
    // L'accès se calcule une fois, dès que le projet existe (son rang parmi les projets du
    // studio ne bouge pas pendant la génération) : chaque évènement part déjà expurgé si le
    // projet est verrouillé, le texte complet n'atteint jamais le réseau.
    let access: ProjectAccess | null = null;
    await createProjectStreaming(req.userId!, text, overrides as any, async (evt) => {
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

/** Édition manuelle : cases cochées, dépenses réelles, textes modifiés à la main. */
projectRoutes.patch("/:id", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const body = z.object({
    checked: z.record(z.string().max(80), z.boolean()).optional(),
    spent: z.record(z.number().min(0)).optional(),
    title: z.string().min(2).max(60).optional(),
    /** Non exposées à la création par le modèle (raw text uniquement, voir orchestrator.ts
        briefSchema) : modifiables seulement ici, à la main. buildSchedule (domain/quantities.ts)
        recalcule le planning à partir de la nouvelle heure via derive() plus bas. */
    date: z.string().max(40).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide (HH:MM)").optional(),
    place: z.string().max(120).optional(),
    /** Seuls les deux textes éditables de la carte (frontend : data-inv). Une table libre
        fusionnée à chaque appel laissait grossir le projet sans fin. */
    invitation: z.object({ line1: z.string().max(60).optional(), line5: z.string().max(120).optional() }).optional(),
    guestList: z.array(z.object({
      name: z.string().min(1).max(40),
      status: z.enum(["Vient", "Peut-être", "Ne vient pas"]),
      via: z.enum(["lien", "manuel"]),
      email: z.string().email().max(120).nullable().optional(),
      // Gardé quand l'organisatrice modifie la liste : sinon « on vient à 3 » redevenait 1.
      count: z.number().int().min(1).max(10).optional(),
    })).max(1000).optional(),
    /** Les noms que l'écran de l'organisatrice connaissait en préparant guestList. Une réponse
        arrivée par le lien entre-temps n'y figure pas : elle est gardée, pas effacée. Absent
        (anciens clients) : la liste envoyée remplace tout, comme avant. */
    guestListSeen: z.array(z.string().max(40)).max(1000).optional(),
    /** Rappel par email programmé : une date ISO future, ou null pour annuler. Reprogrammer
        (même déjà envoyé) relance un envoi à la nouvelle date, voir plus bas. */
    reminderScheduledAt: z.string().datetime().nullable().optional(),
    /** Photo de sa main pour le nail art (URI data, voir domain/imageInput.ts), ou null pour
        la retirer. Zod borne seulement la longueur : le vrai contrôle est fait plus bas, à la
        main, parce qu'une erreur Zod sort en « Requête invalide » et que l'utilisatrice vient
        de choisir cette photo, elle doit lire pourquoi elle est refusée (à la création, la
        même photo est ignorée en silence : il n'y avait rien à lui dire à ce moment-là). */
    onglesPhoto: z.string().max(400_000).nullable().optional(),
    /** Capture d'écran d'un projet Tech (étude de cas) : mêmes bornes, même contrôle. */
    techCapture: z.string().max(400_000).nullable().optional(),
    /** Notes du Creative Board : jamais générées par le modèle, l'utilisatrice écrit et
        déplace elle-même, le client renvoie le tableau complet (même motif que guestList). */
    notes: z.array(z.object({
      id: z.string().min(1).max(40),
      text: z.string().max(280),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      color: z.string().max(20),
    })).max(30).optional(),
    /** Cérémonie (voir domain/ceremony.ts) : ce qu'elle saisit elle-même. Chaque clé présente
        remplace la précédente en entier (même motif que guestList), normalisée par le domaine.
        Les temps ne changent que de date ou d'heure : en ajouter ou en retirer changerait ce
        que le modèle a réparti, c'est une nouvelle génération, pas une édition. */
    ceremony: z.object({
      temps: z.array(z.object({
        kind: z.string().max(20),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide (HH:MM)").nullable(),
      })).max(6).optional(),
      pagne: z.object({
        wearers: z.number().int().min(1).max(2000).nullable(),
        piecePrice: z.number().int().min(500).max(1_000_000).nullable(),
      }).optional(),
      cotisations: z.array(z.object({
        id: z.string().max(40).optional(),
        name: z.string().min(1).max(60),
        promised: z.number().min(0).max(100_000_000),
        given: z.number().min(0).max(100_000_000),
        phone: z.string().max(30).nullable().optional(),
      })).max(200).optional(),
      assignees: z.record(z.string().max(60)).optional(),
      tresorierNom: z.string().max(60).nullable().optional(),
      tresorierMomo: z.string().max(40).nullable().optional(),
    }).optional(),
    contactPhone: z.string().max(40).nullable().optional(),
    /** La photo d'un produit de la vitrine (son nom tel qu'affiché), ou null pour la retirer. */
    productPhoto: z.object({ name: z.string().min(1).max(60), photo: z.string().max(400_000).nullable() }).optional(),
    brandProducts: z.array(z.object({
      name: z.string().min(1).max(60),
      price: z.number().int().min(100).max(10_000_000),
      note: z.string().max(160).optional(),
    })).min(1).max(30).optional(),
  }).parse(req.body);
  for (const value of [body.onglesPhoto, body.techCapture, body.productPhoto?.photo]) {
    if (typeof value !== "string") continue;
    const photo = checkPhoto(value);
    if (!photo.ok) return res.status(400).json({ error: photo.reason, pourUtilisatrice: true });
  }
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  tagUsage(p.id, p.studio);
  const access = await requireUnlocked(req.userId!, p);
  if (body.checked) {
    // Une case décochée n'a rien à garder ; au-delà du plafond, le projet ne grossit plus.
    // Calculé à part avant d'écrire : en mémoire, p est l'objet stocké lui-même.
    const merged: Record<string, boolean> = { ...p.checked, ...body.checked };
    for (const [k, v] of Object.entries(merged)) if (!v) delete merged[k];
    if (Object.keys(merged).length > MAX_CHECKED) return res.status(400).json({ error: "Trop de cases cochées sur ce projet", pourUtilisatrice: true });
    p.checked = merged;
  }
  if (body.title) p.title = body.title;
  // La carte complète porte ces textes écrits dans l'image : changés, elle est à refaire.
  if ((body.title || body.date !== undefined || body.time || body.place !== undefined || body.invitation) && p.modules.images?.carte !== undefined)
    delete p.modules.images.carte;
  if (body.title && p.studio === "brand" && p.modules.images?.logo !== undefined) delete p.modules.images.logo;
  if (body.date !== undefined) p.date = body.date || null;
  if (body.time) p.time = body.time;
  if (body.place !== undefined) p.place = body.place || null;
  if (body.invitation) p.modules.invitation = { ...(p.modules.invitation ?? {}), ...body.invitation };
  if (body.guestList) p.guestList = mergeGuests(p.guestList, body.guestList, body.guestListSeen);
  if (body.reminderScheduledAt !== undefined) {
    p.reminderScheduledAt = body.reminderScheduledAt; p.reminderSentAt = null;
    p.reminderDelivered = []; p.reminderAttempts = 0;
  }
  if (body.notes) p.notes = body.notes;
  if (body.onglesPhoto !== undefined) {
    p.onglesPhoto = body.onglesPhoto ? body.onglesPhoto.trim() : null;
    // Les photos d'ongles déjà là ont été peintes sur des mains génériques : elles sont
    // devenues fausses. On les retire (la case affiche « Photo non générée » avec son bouton
    // Régénérer) plutôt que de relancer le fournisseur d'images depuis une route d'édition
    // manuelle : c'est l'utilisatrice qui décide de dépenser du quota, jamais un PATCH.
    for (const key of Object.keys(p.modules.images ?? {})) if (key.startsWith("nail")) delete p.modules.images[key];
  }
  if (body.techCapture !== undefined) {
    p.techCapture = body.techCapture ? body.techCapture.trim() : null;
    // Même règle que la photo de main : l'ancienne photo est retirée, pas relancée.
    if (p.modules.images) delete p.modules.images.mockup;
  }
  if (body.ceremony) {
    if (!p.ceremony) return res.status(400).json({ error: "Ce projet n'est pas une cérémonie" });
    const c = body.ceremony;
    if (c.temps?.length) {
      const edits = parseTemps(c.temps, p.ceremony.kind);
      p.ceremony.temps = p.ceremony.temps.map((t) => edits.find((e) => e.kind === t.kind) ?? t);
    }
    if (c.pagne) p.ceremony.pagne = parsePagneOverrides(c.pagne);
    if (c.cotisations) p.ceremony.cotisations = parseCotisations(c.cotisations);
    if (c.assignees) p.ceremony.assignees = parseAssignees(c.assignees);
    if (c.tresorierNom !== undefined) p.ceremony.tresorierNom = c.tresorierNom ? c.tresorierNom.trim() : null;
    if (c.tresorierMomo !== undefined) p.ceremony.tresorierMomo = c.tresorierMomo ? c.tresorierMomo.trim() : null;
  }
  if (body.productPhoto) {
    if (p.studio !== "brand") return res.status(400).json({ error: "Ce projet n'est pas une marque" });
    const names = (p.modules.products?.products ?? []).map((x: { name: string }) => productKey(x.name));
    const key = productKey(body.productPhoto.name);
    if (!names.includes(key)) return res.status(400).json({ error: "Ce produit n'est pas dans ta collection", pourUtilisatrice: true });
    const photos = { ...(p.productPhotos ?? {}) };
    if (body.productPhoto.photo) photos[key] = body.productPhoto.photo.trim(); else delete photos[key];
    if (Object.keys(photos).length > MAX_PRODUCT_PHOTOS) return res.status(400).json({ error: "Trop de photos produits", pourUtilisatrice: true });
    p.productPhotos = photos;
  }
  if (body.brandProducts) {
    if (p.studio === "brand") {
      p.productPhotos = keepPhotosOf(p.productPhotos, body.brandProducts.map((b) => b.name),
        (p.modules.products?.products ?? []).map((x: { name: string }) => x.name));
      p.modules.products = {
        products: body.brandProducts.map(b => ({
          name: b.name.trim(),
          price: Math.round(b.price / 100) * 100,
          note: b.note?.trim() || "",
        })),
      };
    }
  }
  if (body.contactPhone !== undefined) {
    p.contactPhone = body.contactPhone ? body.contactPhone.trim() : null;
  }
  if (body.spent && p.modules.budget?.lines)
    for (const line of p.modules.budget.lines) if (body.spent[line.cat] != null) line.real = body.spent[line.cat]!;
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
