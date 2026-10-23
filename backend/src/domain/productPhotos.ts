import { createHash } from "node:crypto";

/** Les photos produits sont rangées par nom (les produits sont une liste que la créatrice
    réordonne et réécrit) : « Huile visage » et « huile  visage » sont le même produit. */
export const productKey = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 60);

/** Clé d'adresse de la photo (http/imageLinks.ts, lettres, chiffres et tirets seulement). */
export const productLinkKey = (name: string): string =>
  "pp-" + createHash("sha256").update(productKey(name)).digest("hex").slice(0, 12);

/** Une photo par produit au plus, et pas plus de produits qu'une collection n'en compte. */
export const MAX_PRODUCT_PHOTOS = 30;

/** Après une modification de la collection : la photo suit son produit. Même nombre de produits
    qu'avant, c'est une retouche (nom ou prix) : la photo reste à sa place, même renommé. Sinon
    (ajout, retrait), elle suit le nom, et la photo d'un produit retiré part avec lui. */
export function keepPhotosOf(photos: Record<string, string> | undefined, names: string[], before: string[] = []): Record<string, string> {
  const old = photos ?? {};
  const out: Record<string, string> = {};
  names.forEach((name, i) => {
    const key = productKey(name);
    const same = old[key];
    const moved = before.length === names.length && before[i] ? old[productKey(before[i]!)] : undefined;
    const photo = same ?? moved;
    if (photo) out[key] = photo;
  });
  return out;
}
