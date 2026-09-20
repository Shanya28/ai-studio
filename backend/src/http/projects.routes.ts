import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, rateLimit, type AuthedRequest } from "./middleware.js";
import { createProject, createProjectStreaming, regenerate, ask, applyOps, derive, restoreVersion } from "../ai/orchestrator.js";
import { PatchOpSchema } from "../ai/schemas.js";
import { getUsage, onUsage, AiError } from "../ai/client.js";
import { spendCredits, refundCredits } from "../billing/index.js";

export const projectRoutes = Router();
projectRoutes.use(auth);

/** Chaque appel modèle atterrit ici pour être écrit dans ai_calls (no-op en mémoire).
 * Câblé côté route plutôt que dans ai/client.ts ou l'orchestrateur pour ne pas leur faire
 * connaître le store ; un échec d'écriture est journalisé mais ne remonte jamais à l'appelant. */
onUsage((row) => {
  store.recordAiCall(row).catch((err) => console.error("Écriture ai_calls échouée :", err));
});

/** Les routes qui appellent le modèle sont limitées plus sévèrement que les autres. */
const aiLimit = rateLimit(12, 60 * 60 * 1000);
const writeLimit = rateLimit(120, 60 * 1000);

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
  res.status(201).json(project);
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
    await createProjectStreaming(req.userId!, text, overrides as any, async (evt) => {
      await store.saveProject(evt.project);
      write(evt);
    });
  } catch (err) {
    const message = err instanceof AiError ? err.message : "La génération a échoué";
    if (!started) { res.status(502).json({ error: message }); return; }
    write({ type: "error", message });
  }
  res.end();
}));

projectRoutes.get("/:id", asyncRoute(async (req: AuthedRequest, res) => {
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  res.json(p);
}));

projectRoutes.delete("/:id", asyncRoute(async (req: AuthedRequest, res) => {
  const ok = await store.deleteProject(req.params.id!, req.userId!);
  res.status(ok ? 204 : 404).end();
}));

/** Édition manuelle : cases cochées, dépenses réelles, textes modifiés à la main. */
projectRoutes.patch("/:id", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const body = z.object({
    checked: z.record(z.boolean()).optional(),
    spent: z.record(z.number().min(0)).optional(),
    title: z.string().min(2).max(60).optional(),
    /** Non exposées à la création par le modèle (raw text uniquement, voir orchestrator.ts
        briefSchema) : modifiables seulement ici, à la main. buildSchedule (domain/quantities.ts)
        recalcule le planning à partir de la nouvelle heure via derive() plus bas. */
    date: z.string().max(40).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide (HH:MM)").optional(),
    place: z.string().max(120).optional(),
    invitation: z.record(z.string().max(120)).optional(),
    guestList: z.array(z.object({
      name: z.string().min(1).max(40),
      status: z.enum(["Vient", "Peut-être", "Ne vient pas"]),
      via: z.enum(["lien", "manuel"]),
      email: z.string().email().max(120).nullable().optional(),
    })).optional(),
    /** Rappel par email programmé : une date ISO future, ou null pour annuler. Reprogrammer
        (même déjà envoyé) relance un envoi à la nouvelle date, voir plus bas. */
    reminderScheduledAt: z.string().datetime().nullable().optional(),
    /** Notes du Creative Board : jamais générées par le modèle, l'utilisatrice écrit et
        déplace elle-même, le client renvoie le tableau complet (même motif que guestList). */
    notes: z.array(z.object({
      id: z.string().min(1).max(40),
      text: z.string().max(280),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      color: z.string().max(20),
    })).max(30).optional(),
  }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  if (body.checked) Object.assign(p.checked, body.checked);
  if (body.title) p.title = body.title;
  if (body.date !== undefined) p.date = body.date || null;
  if (body.time) p.time = body.time;
  if (body.place !== undefined) p.place = body.place || null;
  if (body.invitation) p.modules.invitation = { ...(p.modules.invitation ?? {}), ...body.invitation };
  if (body.guestList) p.guestList = body.guestList;
  if (body.reminderScheduledAt !== undefined) { p.reminderScheduledAt = body.reminderScheduledAt; p.reminderSentAt = null; }
  if (body.notes) p.notes = body.notes;
  if (body.spent && p.modules.budget?.lines)
    for (const line of p.modules.budget.lines) if (body.spent[line.cat] != null) line.real = body.spent[line.cat]!;
  derive(p);
  await store.saveProject(p);
  res.json(p);
}));

/** L'assistant contextuel : une phrase entre, des opérations appliquées sortent. */
projectRoutes.post("/:id/ask", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { message } = z.object({ message: z.string().min(2).max(500) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  const out = await ask(p, message);
  await store.saveProject(p);
  res.json({ reply: out.reply, focus: out.focus, ops: out.ops, project: p });
}));

/** Application directe d'opérations, sans passer par le modèle (boutons de l'interface). */
projectRoutes.post("/:id/ops", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { ops } = z.object({ ops: z.array(PatchOpSchema).max(6) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  await applyOps(p, ops);
  await store.saveProject(p);
  res.json(p);
}));

/** Preuve de concept du gating par crédits (phase 1) : dépense avant l'appel modèle,
    remboursement tracé si la régénération échoue. Les autres routes IA restent gratuites. */
projectRoutes.post("/:id/regenerate", aiLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { module } = z.object({ module: z.string().min(2).max(30) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  await spendCredits(req.userId!, "module.regenerate");
  try {
    await regenerate(p, module);
  } catch (err) {
    await refundCredits(req.userId!, "module.regenerate");
    throw err;
  }
  await store.saveProject(p);
  res.json(p);
}));

/** Restaure une version conservée dans l'historique du projet (5 dernières, voir orchestrator.ts). */
projectRoutes.post("/:id/restore", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { versionId } = z.object({ versionId: z.string().min(1) }).parse(req.body);
  const p = await store.getProject(req.params.id!, req.userId!);
  if (!p) return res.status(404).json({ error: "Projet introuvable" });
  try {
    restoreVersion(p, versionId);
  } catch {
    return res.status(404).json({ error: "Version introuvable" });
  }
  await store.saveProject(p);
  res.json(p);
}));

projectRoutes.get("/_usage/recent", asyncRoute(async (_req, res) => {
  const rows = getUsage();
  res.json({
    calls: rows.length,
    costUsd: Number(rows.reduce((s, r) => s + r.costUsd, 0).toFixed(4)),
    avgMs: rows.length ? Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length) : 0,
    repairRate: rows.length ? Number((rows.filter((r) => r.repaired).length / rows.length).toFixed(2)) : 0,
    rows: rows.slice(-25),
  });
}));
