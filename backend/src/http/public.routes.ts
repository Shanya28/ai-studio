import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { accessFor } from "../billing/index.js";
import { asyncRoute, rateLimit } from "./middleware.js";
import { derive } from "../ai/orchestrator.js";

/** Pages d'invitation : accessibles sans compte, c'est tout l'intérêt du lien. */
export const publicRoutes = Router();
const rsvpLimit = rateLimit(20, 10 * 60 * 1000);

publicRoutes.get("/i/:slug", asyncRoute(async (req, res) => {
  const p = await store.getProjectByLink(`i/${req.params.slug}`);
  if (!p) return res.status(404).json({ error: "Invitation introuvable" });
  // Un projet verrouillé (deuxième Event non payé) n'a pas de page publique : ses invitées ne
  // doivent jamais voir une invitation que l'organisatrice ne peut pas encore envoyer.
  const access = await accessFor(p.userId, p);
  if (!access.unlocked) return res.status(404).json({ error: "Cette page n'est pas encore activée" });
  res.json({
    title: p.title,
    studio: p.studio,
    type: p.type,
    date: p.date, time: p.time, place: p.place,
    palette: p.palette,
    invitation: p.modules.invitation ?? null,
    photo: p.modules.images?.invitation?.url ?? p.modules.images?.brand?.url ?? p.modules.images?.product?.url ?? null,
    theme: p.modules.theme ? { name: p.modules.theme.name, dress: p.modules.theme.dress } : null,
    strategy: p.modules.strategy ?? null,
    visual: p.modules.visual ?? null,
    products: p.modules.products?.products ?? [],
    contactPhone: p.contactPhone ?? null,
    vibe: p.vibe,
    host: null,
    responded: p.guestList.length,
    /** Mention « Créé avec AI Studio for Girls » : sur le projet gratuit, jamais payé ou Créatrice. */
    branding: access.branding,
  });
}));

publicRoutes.post("/i/:slug/rsvp", rsvpLimit, asyncRoute(async (req, res) => {
  const { name, status, email, website } = z.object({
    name: z.string().min(1).max(40),
    status: z.enum(["Vient", "Peut-être", "Ne vient pas"]),
    // Optionnel : si l'invitée le laisse, elle reçoit directement le rappel programmé par
    // l'organisatrice sans que celle-ci ait à ressaisir chaque adresse à la main.
    email: z.string().email().max(120).optional(),
    // Honeypot anti-spam : champ caché aux vraies visiteuses (CSS + aria-hidden côté
    // frontend), qu'un robot basique remplit quand même. Rempli => réponse identique à un
    // succès normal, mais rien n'est écrit, pour ne jamais indiquer au robot qu'il a été repéré.
    website: z.string().max(200).optional(),
  }).parse(req.body);
  if (website) return res.status(201).json({ ok: true, message: "C'est noté" });
  const p = await store.getProjectByLink(`i/${req.params.slug}`);
  if (!p) return res.status(404).json({ error: "Invitation introuvable" });
  const existing = p.guestList.find((g) => g.name.toLowerCase() === name.toLowerCase());
  if (existing) { existing.status = status; if (email) existing.email = email; }
  else p.guestList.push({ name, status, via: "lien", email: email ?? null });
  derive(p);
  await store.saveProject(p);
  res.status(201).json({ ok: true, message: "C'est noté" });
}));
