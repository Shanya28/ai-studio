import { Router } from "express";
import { productLinkKey } from "../domain/productPhotos.js";
import { store } from "../store/index.js";
import { accessFor } from "../billing/index.js";
import { asyncRoute, rateLimit } from "./middleware.js";
import { dataFor, imageLink } from "./imageLinks.js";
import { env } from "../env.js";
import type { Project } from "../ai/orchestrator.js";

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
    /** De la stratégie, seule la promesse sort, pour remplacer une bio manquante : le reste
        (cible, valeurs...) ne sert à rien à une cliente venue voir les pièces et les prix. */
    strategy: p.modules.strategy ? { promesse: p.modules.strategy.promesse } : null,
    visual: p.modules.visual ? { logo: p.modules.visual.logo } : null,
    products: (p.modules.products?.products ?? []).map((prod: { name: string }) => ({ ...prod, photo: imageLink(p, productLinkKey(prod.name)) })),
    /** Les textes écrits pour ses clientes (slogan, bio Instagram), et ses photos générées,
        chacune à son adresse (http/imageLinks.ts). */
    tagline: p.modules.names?.taglines?.[0] ?? null,
    bio: p.modules.social?.bio ?? null,
    photos: { brand: imageLink(p, "brand"), product: imageLink(p, "product"), packaging: imageLink(p, "packaging"), social: imageLink(p, "social"), logo: imageLink(p, "logo") },
    contactPhone: p.contactPhone ?? null,
    /** Ses réglages de boutique (domain/shop.ts), la couverture à son adresse. */
    shop: { ...(p.shop ?? {}), cover: imageLink(p, "cover") },
  });
}));

/** Aperçu d'une boutique quand son lien est collé dans WhatsApp, Instagram ou Facebook : ces
    applis lisent les balises de la page sans exécuter de JavaScript, elles montraient donc
    toujours le nom et l'image de Wura. frontend/vercel.json leur envoie cette page-ci à
    l'adresse /b/:slug ; les vraies visiteuses y reçoivent l'appli. */
export const previewRoutes = Router();

/** Au-delà, WhatsApp n'affiche pas l'image. */
const PREVIEW_MAX_BYTES = 600_000;
const html = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sa couverture, sinon la vraie photo d'une pièce, sinon une photo générée. */
function previewImage(p: Project): string | null {
  const pieces = (p.modules.products?.products ?? []).map((x: { name: string }) => productLinkKey(x.name));
  const key = ["cover", ...pieces, "brand", "product", "packaging"].find((k) => {
    const data = dataFor(p, k);
    return data && data.length * 0.75 <= PREVIEW_MAX_BYTES;
  });
  return key ? `${env.publicBaseUrl}${imageLink(p, key)}` : null;
}

// Ces lectures arrivent toutes par les adresses de Vercel : une limite commune, donc plus large.
previewRoutes.get("/:slug", rateLimit(1200, 10 * 60 * 1000), asyncRoute(async (req, res) => {
  const slug = req.params.slug!;
  const p = await store.getProjectByLink(`i/${slug}`);
  const open = p && (await accessFor(p.userId, p)).unlocked ? p : null;
  const title = open?.title ?? "Boutique introuvable";
  const text = open ? open.shop?.notice || open.modules.names?.taglines?.[0] || "Découvre ma boutique et commande sur WhatsApp" : "Cette boutique n'existe pas ou n'est plus en ligne.";
  const image = open ? previewImage(open) : null;
  const meta = [["type", "website"], ["site_name", title], ["title", title], ["description", text], ["locale", "fr_FR"],
    ["url", `${env.frontendUrl}/b/${encodeURIComponent(slug)}`], ...(image ? [["image", image], ["image:alt", title]] : [])];
  // Une personne arrivée ici par erreur (appli inconnue) repart vers la boutique.
  res.status(open ? 200 : 404).type("html").setHeader("Cache-Control", "public, max-age=300");
  res.send(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${html(title)}</title>
<meta name="description" content="${html(text)}">
${meta.map(([k, v]) => `<meta property="og:${k}" content="${html(v!)}">`).join("\n")}
<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
<meta http-equiv="refresh" content="0;url=${html(`${env.frontendUrl}/#/i/${encodeURIComponent(slug)}`)}">
</head><body></body></html>`);
}));
