import { createHash, createHmac } from "crypto";
import { env } from "../env.js";
import type { Project } from "../ai/orchestrator.js";
import { productLinkKey } from "../domain/productPhotos.js";

/**
 * Photos servies à part plutôt que dans le JSON du projet. Elles restent stockées en URI data
 * dans le projet (modules.images, productPhotos), mais chaque réponse HTTP les
 * remplace par une adresse `/img/<projet>/<clé>-<empreinte>?s=<signature>` : cocher une case
 * ne retélécharge plus des centaines de ko de photos, et le téléphone garde chaque photo en
 * cache (l'empreinte change avec la photo, l'adresse est donc immuable).
 *
 * L'adresse est relative : le frontend la préfixe de l'adresse du backend (lib/photo.ts,
 * assetUrl). La signature (HMAC sur projet, clé et empreinte) empêche de deviner l'adresse
 * d'une photo d'un autre projet ; seul celui qui a reçu le projet, donc qui y avait accès,
 * la connaît. Une photo remplacée change d'empreinte, l'ancienne adresse répond 404.
 */

export const fingerprint = (dataUri: string) => createHash("sha256").update(dataUri).digest("hex").slice(0, 16);
export const sign = (projectId: string, key: string, hash: string) =>
  createHmac("sha256", env.jwtSecret).update(`${projectId}/${key}/${hash}`).digest("hex").slice(0, 32);

/** Clés possibles : une photo générée (packaging, logo...), la photo d'un produit envoyée par
    la créatrice (pp-...), ou la couverture de sa boutique (cover). Lettres, chiffres et tirets seulement. */
export const KEY = /^[a-zA-Z0-9-]{1,40}$/;

function linkFor(projectId: string, key: string, dataUri: string): string {
  const hash = fingerprint(dataUri);
  return `/img/${encodeURIComponent(projectId)}/${key}-${hash}?s=${sign(projectId, key, hash)}`;
}

const isDataUri = (v: unknown): v is string => typeof v === "string" && v.startsWith("data:");

/** La photo stockée derrière une clé, ou null. */
export function dataFor(p: Project, key: string): string | null {
  if (key.startsWith("pp-")) {
    const hit = Object.entries(p.productPhotos ?? {}).find(([name]) => productLinkKey(name) === key);
    return hit && isDataUri(hit[1]) ? hit[1] : null;
  }
  if (key === "cover") return isDataUri(p.shop?.cover) ? p.shop.cover : null;
  const legacy = key === "packagingImage" ? p.modules[key]?.url : undefined;
  const url = legacy ?? p.modules.images?.[key]?.url;
  return isDataUri(url) ? url : null;
}

/** Copie du projet prête à partir sur le réseau : photos en adresses, et historique sans
    photos (les anciennes versions en gardaient une copie complète). Le projet stocké ne change pas. */
export function withImageLinks<T extends Project>(p: T): T {
  const modules = { ...p.modules };
  if (modules.images) {
    modules.images = Object.fromEntries(Object.entries(modules.images as Record<string, { url: string } | null>).map(([k, img]) =>
      [k, img && isDataUri(img.url) && KEY.test(k) ? { ...img, url: linkFor(p.id, k, img.url) } : img]));
  }
  if (isDataUri(modules.packagingImage?.url)) modules.packagingImage = { ...modules.packagingImage, url: linkFor(p.id, "packagingImage", modules.packagingImage.url) };
  return {
    ...p,
    modules,
    shop: p.shop && { ...p.shop, cover: isDataUri(p.shop.cover) ? linkFor(p.id, "cover", p.shop.cover) : undefined },
    productPhotos: p.productPhotos && Object.fromEntries(Object.entries(p.productPhotos)
      .map(([name, uri]) => [name, isDataUri(uri) ? linkFor(p.id, productLinkKey(name), uri) : uri])),
    history: (p.history ?? []).map((h) => ({ ...h, snapshot: { ...h.snapshot, modules: { ...h.snapshot.modules, images: undefined } } })),
  };
}

/** Adresse d'une photo générée du projet, pour la page publique (qui choisit ses champs). */
export const imageLink = (p: Project, key: string): string | null => {
  const data = dataFor(p, key);
  return data ? linkFor(p.id, key, data) : null;
};

