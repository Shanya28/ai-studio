/**
 * Réglages de la boutique publique, choisis par la créatrice (30 décembre 2026) : l'allure, sa
 * photo de couverture, un message du moment, ses infos pratiques et ses réseaux. Rien ici n'est
 * généré : ce sont ses mots et sa photo, donc gratuit. Rangé dans `Project.shop` (JSON du projet).
 */
export const SHOP_LOOKS = ["classique", "photo", "catalogue"] as const;
export type ShopLook = (typeof SHOP_LOOKS)[number];

export interface ShopSettings {
  look?: ShopLook;
  /** Bandeau tout en haut : « Livraison offerte à Cotonou ce week-end ». */
  notice?: string;
  delivery?: string;
  payment?: string;
  /** Nom de compte seul, sans @ ni adresse : le lien est construit par l'affichage. */
  instagram?: string;
  tiktok?: string;
  /** Sa photo de couverture, en URI data (envoyée en adresse, http/imageLinks.ts). */
  cover?: string;
}

/** Une couverture s'affiche en grand, d'où plus de pixels qu'une photo de produit. Le poids tient
    sous la limite de corps HTTP (256 ko, index.ts) une fois en base64. */
export const COVER_LIMITS = { side: 1200, bytes: 170_000 };

/** Ce qu'elle tape (« @perles.awa », « instagram.com/perles.awa/?hl=fr ») ramené au nom du compte.
    null si ce n'en est pas un : l'adresse finit dans un lien public, rien d'autre n'y entre. */
export function socialHandle(input: string): string | null {
  const link = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram|tiktok)\.com\/([^/?#]*)/i.exec(input.trim());
  const s = (link ? link[1]! : input.trim()).replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s : null;
}

export type ShopPatch = Partial<Record<"notice" | "delivery" | "payment" | "instagram" | "tiktok", string>> & { look?: ShopLook };

/** Applique ce qu'elle a changé, sans toucher au reste ; un champ vidé disparaît. */
export function patchShop(current: ShopSettings | undefined, patch: ShopPatch): { ok: true; shop: ShopSettings } | { ok: false; reason: string } {
  const shop: ShopSettings = { ...(current ?? {}) };
  if (patch.look) shop.look = patch.look;
  for (const k of ["notice", "delivery", "payment"] as const) {
    if (patch[k] === undefined) continue;
    const v = patch[k]!.trim();
    if (v) shop[k] = v; else delete shop[k];
  }
  for (const [k, label] of [["instagram", "Instagram"], ["tiktok", "TikTok"]] as const) {
    if (patch[k] === undefined) continue;
    if (!patch[k]!.trim()) { delete shop[k]; continue; }
    const h = socialHandle(patch[k]!);
    if (!h) return { ok: false, reason: `Écris seulement le nom de ton compte ${label}, par exemple perles.awa` };
    shop[k] = h;
  }
  return { ok: true, shop };
}
