import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { env } from "../env.js";
import { checkPhoto, SCREENSHOT_LIMITS } from "../domain/imageInput.js";
import { asyncRoute, auth, rateLimit, type AuthedRequest } from "./middleware.js";

/** Formulaire « Mon avis » de la période de test : une testeuse connectée envoie ce qui l'a
    bloquée ou surprise, l'admin le lit dans #/admin-retours (admin.routes.ts). Pas un chat :
    rien ne lui répond dans l'appli, l'opératrice revient vers elle par ses propres moyens. */
export const feedbackRoutes = Router();
// Assez pour signaler chaque écran d'une séance de test, trop peu pour remplir la base.
const limit = rateLimit(30, 60 * 60 * 1000);

const FeedbackSchema = z.object({
  kind: z.enum(["bloque", "bizarre", "idee", "aime"]),
  message: z.string().trim().min(3, "Écris quelques mots").max(2000, "2 000 caractères au plus"),
  mission: z.string().regex(/^[A-Z0-9]{2,4}$/).nullable().optional(),
  step: z.number().int().min(1).max(20).nullable().optional(),
  view: z.string().regex(/^[a-z-]{1,40}$/),
  projectId: z.string().max(64).nullable().optional(),
  device: z.string().max(300).default(""),
  screenshot: z.string().nullable().optional(),
});

feedbackRoutes.post("/", auth, limit, asyncRoute(async (req: AuthedRequest, res) => {
  if (!env.feedbackOpen) return res.status(404).json({ error: "La période de test est terminée, merci pour ton aide.", pourUtilisatrice: true });
  const body = FeedbackSchema.parse(req.body);
  let screenshot: string | null = null;
  if (body.screenshot) {
    const check = checkPhoto(body.screenshot, SCREENSHOT_LIMITS);
    if (!check.ok) return res.status(400).json({ error: check.reason, pourUtilisatrice: true });
    screenshot = body.screenshot.trim();
  }
  // Le studio se lit sur le projet, et seulement s'il est à elle : un identifiant inventé ou
  // celui d'une autre est simplement oublié.
  const project = body.projectId ? await store.getProject(body.projectId, req.userId!) : null;
  const row = await store.createFeedback({
    userId: req.userId!, kind: body.kind, message: body.message, mission: body.mission ?? null, step: body.step ?? null, view: body.view,
    projectId: project?.id ?? null, studio: project?.studio ?? null, device: body.device, screenshot,
  });
  res.status(201).json({ ok: true, id: row.id });
}));
