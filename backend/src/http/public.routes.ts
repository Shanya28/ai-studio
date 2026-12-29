import { Router } from "express";
import { productLinkKey } from "../domain/productPhotos.js";
import { store } from "../store/index.js";
import { accessFor } from "../billing/index.js";
import { asyncRoute, rateLimit } from "./middleware.js";
import { imageLink } from "./imageLinks.js";

/** Boutiques : accessibles sans compte, c'est tout l'intérêt du lien. */
export const publicRoutes = Router();

/** Assez large pour une cliente qui recharge, assez serré pour qu'on ne devine pas un lien en
    essayant des suffixes. */
const readLimit = rateLimit(120, 10 * 60 * 1000);

publicRoutes.get("/i/:slug", readLimit, asyncRoute(async (req, res) => {
  const p = await store.getProjectByLink(`i/${req.params.slug}`);
  if (!p) return res.status(404).json({ error: "Boutique introuvable" });
  // Une marque verrouillée n'a pas de page publique.
  if (!(await accessFor(p.userId, p)).unlocked) return res.status(404).json({ error: "Cette page n'est pas encore activée", pourUtilisatrice: true });
  res.json({
    title: p.title,
    type: p.type,
    palette: p.palette,
    /** De la stratégie, seuls la promesse et les valeurs s'affichent sur la boutique : la cible et
        la différenciation sont des notes de travail de la créatrice, pas des textes pour ses clientes. */
    strategy: p.modules.strategy ? { promesse: p.modules.strategy.promesse, valeurs: p.modules.strategy.valeurs } : null,
    visual: p.modules.visual ? { logo: p.modules.visual.logo } : null,
    products: (p.modules.products?.products ?? []).map((prod: { name: string }) => ({ ...prod, photo: imageLink(p, productLinkKey(prod.name)) })),
    /** Les textes écrits pour ses clientes (slogan, bio Instagram), et ses photos générées,
        chacune à son adresse (http/imageLinks.ts). */
    tagline: p.modules.names?.taglines?.[0] ?? null,
    bio: p.modules.social?.bio ?? null,
    photos: { brand: imageLink(p, "brand"), product: imageLink(p, "product"), packaging: imageLink(p, "packaging"), social: imageLink(p, "social"), logo: imageLink(p, "logo") },
    contactPhone: p.contactPhone ?? null,
  });
}));
