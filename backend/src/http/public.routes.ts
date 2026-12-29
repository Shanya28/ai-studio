import { Router } from "express";
import { productLinkKey } from "../domain/productPhotos.js";
import { z } from "zod";
import { store } from "../store/index.js";
import { accessFor, isPremium } from "../billing/index.js";
import { asyncRoute, rateLimit } from "./middleware.js";
import { derive } from "../ai/orchestrator.js";
import { imageLink } from "./imageLinks.js";
import { referralCodeOf } from "../billing/referral.js";

/** Pages d'invitation : accessibles sans compte, c'est tout l'intérêt du lien. */
export const publicRoutes = Router();
const rsvpLimit = rateLimit(20, 10 * 60 * 1000);
/** Borne la liste (et donc les rappels envoyés) qu'un robot pourrait remplir via le lien. */
const MAX_GUESTS = 1000;

/** Lecture d'une invitation : assez large pour une invitée qui recharge, assez serrée pour
    qu'on ne devine pas un lien en essayant des suffixes. */
const readLimit = rateLimit(120, 10 * 60 * 1000);

publicRoutes.get("/i/:slug", readLimit, asyncRoute(async (req, res) => {
  const p = await store.getProjectByLink(`i/${req.params.slug}`);
  if (!p) return res.status(404).json({ error: "Invitation introuvable" });
  // Un projet verrouillé (deuxième Event non payé) n'a pas de page publique : ses invitées ne
  // doivent jamais voir une invitation que l'organisatrice ne peut pas encore envoyer.
  const access = await accessFor(p.userId, p);
  if (!access.unlocked) return res.status(404).json({ error: "Cette page n'est pas encore activée", pourUtilisatrice: true });
  const promo = !p.paidAt && !(await isPremium(p.userId));
  res.json({
    title: p.title,
    studio: p.studio,
    type: p.type,
    date: p.date, time: p.time, place: p.place,
    palette: p.palette,
    invitation: p.modules.invitation ?? null,
    photo: imageLink(p, "invitation") ?? imageLink(p, "brand") ?? imageLink(p, "product"),
    /** Carte d'invitation complète (texte écrit dans l'image), si l'organisatrice l'a générée. */
    card: imageLink(p, "carte"),
    theme: p.modules.theme ? { name: p.modules.theme.name, dress: p.modules.theme.dress } : null,
    /** De la stratégie, seuls la promesse et les valeurs s'affichent sur la vitrine : la cible et
        la différenciation sont des notes de travail de la créatrice, pas des textes pour ses clientes. */
    strategy: p.modules.strategy ? { promesse: p.modules.strategy.promesse, valeurs: p.modules.strategy.valeurs } : null,
    visual: p.modules.visual ? { logo: p.modules.visual.logo } : null,
    products: (p.modules.products?.products ?? []).map((prod: { name: string }) => ({ ...prod, photo: imageLink(p, productLinkKey(prod.name)) })),
    /** Vitrine d'une marque : les textes écrits pour ses clientes (slogan, bio Instagram), jamais
        la stratégie interne, et ses photos générées, chacune à son adresse (http/imageLinks.ts). */
    tagline: p.modules.names?.taglines?.[0] ?? null,
    bio: p.modules.social?.bio ?? null,
    photos: p.studio === "brand"
      ? { brand: imageLink(p, "brand"), product: imageLink(p, "product"), packaging: imageLink(p, "packaging"), social: imageLink(p, "social"), logo: imageLink(p, "logo") }
      : null,
    contactPhone: p.contactPhone ?? null,
    vibe: p.vibe,
    host: null,
    responded: p.guestList.length,
    /** Mention « Créé avec Wura » : sur le projet gratuit, jamais payé ou Créatrice. */
    branding: access.branding,
    /** Invitation faite aux invitées de créer leur propre fête, après leur réponse : tant que
        l'organisatrice n'a rien payé (ni ce projet, ni l'offre Créatrice). Une page sans publicité
        reste un avantage payant. Distinct de branding, qui est éteint pendant le lancement. */
    promo,
    /** Avec promo : une invitée qui s'inscrit depuis la page devient la filleule de
        l'organisatrice (billing/referral.ts). */
    ref: promo ? await referralCodeOf(p.userId) : null,
  });
}));

publicRoutes.post("/i/:slug/rsvp", rsvpLimit, asyncRoute(async (req, res) => {
  const { name, status, email, website, count } = z.object({
    name: z.string().min(1).max(40),
    status: z.enum(["Vient", "Peut-être", "Ne vient pas"]),
    // Optionnel : si l'invitée le laisse, elle reçoit directement le rappel programmé par
    // l'organisatrice sans que celle-ci ait à ressaisir chaque adresse à la main.
    email: z.string().email().max(120).optional(),
    // Elle comprise : « on vient à 3 ». Borné pour qu'une réponse ne remplisse pas la salle.
    count: z.number().int().min(1).max(10).optional(),
    // Honeypot anti-spam : champ caché aux vraies visiteuses (CSS + aria-hidden côté
    // frontend), qu'un robot basique remplit quand même. Rempli => réponse identique à un
    // succès normal, mais rien n'est écrit, pour ne jamais indiquer au robot qu'il a été repéré.
    website: z.string().max(200).optional(),
  }).parse(req.body);
  if (website) return res.status(201).json({ ok: true, message: "C'est noté" });
  const p = await store.getProjectByLink(`i/${req.params.slug}`);
  if (!p) return res.status(404).json({ error: "Invitation introuvable" });
  // Même règle que la page : un projet verrouillé n'a pas de lien public actif.
  if (!(await accessFor(p.userId, p)).unlocked) return res.status(404).json({ error: "Cette page n'est pas encore activée", pourUtilisatrice: true });
  // Le lien est public : n'importe qui peut taper le nom d'une autre invitée. Une réponse qui
  // porte déjà un email ne change qu'avec ce même email, et un email posé n'est jamais remplacé
  // (sinon le rappel de l'organisatrice partirait chez quelqu'un d'autre).
  const existing = p.guestList.find((g) => g.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    if (existing.email && existing.email.toLowerCase() !== email?.toLowerCase())
      return res.status(409).json({ error: "Ce nom a déjà répondu. Indique l'email donné la première fois pour modifier ta réponse.", pourUtilisatrice: true });
    existing.status = status;
    existing.count = status === "Ne vient pas" ? 1 : count ?? existing.count ?? 1;
    if (email && !existing.email) existing.email = email;
  } else {
    if (p.guestList.length >= MAX_GUESTS) return res.status(409).json({ error: "La liste des réponses est complète, contacte l'organisatrice.", pourUtilisatrice: true });
    p.guestList.push({ name, status, via: "lien", email: email ?? null, count: status === "Ne vient pas" ? 1 : count ?? 1 });
  }
  derive(p);
  await store.saveProject(p);
  res.status(201).json({ ok: true, message: "C'est noté" });
}));
