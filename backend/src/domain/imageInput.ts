/**
 * Validation des photos envoyées par l'utilisatrice et servant de référence à un modèle
 * d'image (aujourd'hui : sa main, pour que le nail art soit peint sur SES ongles).
 *
 * Deux raisons d'en faire du domaine pur plutôt qu'un contrôle dans la route :
 * - le client réduit déjà avant l'envoi, le serveur ne le croit pas sur parole ;
 * - c'est une donnée qui vient du dehors et qui repart vers un tiers : sa taille borne ce que
 *   le projet stocke (URI data dans le JSON) et ce que le corps HTTP accepte (256 ko, voir
 *   index.ts). Mieux vaut une règle testée qu'un octet de trop découvert en production.
 */

/** 150 ko décodés, soit ~200 ko une fois en base64 : tient largement sous la limite de corps
    HTTP, et suffit pour un JPEG 512×512 de bonne qualité. */
export const MAX_PHOTO_BYTES = 150_000;
/** Héritée de Cloudflare (images d'entrée strictement plus petites que 512×512). Gemini
    accepte plus grand, mais la borne est gardée : une main se lit très bien en 480 px, la
    photo reste légère dans le JSON du projet, et une image d'entrée plus petite coûte moins
    de jetons d'entrée à chaque photo d'ongles. */
export const MAX_PHOTO_SIDE = 480;

export interface PhotoInfo { mime: "image/jpeg" | "image/png"; bytes: number; width: number; height: number }
export type PhotoCheck = { ok: true; info: PhotoInfo } | { ok: false; reason: string };

/** Dimensions d'un PNG : signature, puis le bloc IHDR dont les deux premiers champs sont la
    largeur et la hauteur en gros-boutiste. */
function pngSize(b: Buffer): { width: number; height: number } | null {
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
  if (b.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/** Dimensions d'un JPEG : on parcourt les segments jusqu'au premier SOF (le cadre qui porte
    la taille). Les marqueurs autonomes (RSTn, SOI, EOI, TEM) n'ont pas de longueur et se
    sautent d'un octet, les autres portent leur longueur sur deux octets. */
function jpegSize(b: Buffer): { width: number; height: number } | null {
  if (b.length < 4 || b.readUInt16BE(0) !== 0xffd8) return null;
  let i = 2;
  while (i + 3 < b.length) {
    if (b[i] !== 0xff) return null; // flux désynchronisé : on ne devine pas
    const marker = b[i + 1]!;
    if (marker === 0xff) { i += 1; continue; } // octets de remplissage avant un marqueur
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    if (len < 2) return null;
    // SOF0..SOF15, sauf DHT (c4), JPGA (c8) et DAC (cc) qui partagent la plage.
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (i + 9 > b.length) return null;
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

/**
 * Vérifie une photo reçue en URI `data:` : type accepté, poids, dimensions réelles lues dans
 * les octets (jamais un champ déclaré par le client). Renvoie une raison en français, prête à
 * être affichée, plutôt qu'un booléen muet.
 */
export function checkPhoto(value: unknown, limits: { side: number; bytes: number } = { side: MAX_PHOTO_SIDE, bytes: MAX_PHOTO_BYTES }): PhotoCheck {
  if (typeof value !== "string" || value.length === 0) return { ok: false, reason: "Photo absente" };
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(value.trim());
  if (!m) return { ok: false, reason: "Format non accepté : envoie une photo JPEG ou PNG" };
  const mime = m[1] as PhotoInfo["mime"];
  const bytes = Buffer.from(m[2]!, "base64");
  if (bytes.length === 0) return { ok: false, reason: "Photo vide" };
  if (bytes.length > limits.bytes) return { ok: false, reason: `Photo trop lourde (${Math.round(bytes.length / 1000)} ko, maximum ${limits.bytes / 1000} ko)` };
  const size = mime === "image/png" ? pngSize(bytes) : jpegSize(bytes);
  if (!size || size.width === 0 || size.height === 0) return { ok: false, reason: "Photo illisible" };
  if (size.width > limits.side || size.height > limits.side) {
    return { ok: false, reason: `Photo trop grande (${size.width}×${size.height}, maximum ${limits.side}×${limits.side})` };
  }
  return { ok: true, info: { mime, bytes: bytes.length, width: size.width, height: size.height } };
}

/** Capture d'écran jointe à un retour de test (http/feedback.routes.ts) : un écran de téléphone
    réduit à 480 px ne se lit plus, d'où un plus grand côté de 1 200 px. Le poids reste sous la
    limite de corps HTTP (256 ko, index.ts) une fois en base64 avec le message. Jamais envoyée
    à un modèle, seulement relue par l'admin. */
export const SCREENSHOT_LIMITS = { side: 1200, bytes: 170_000 };

/** Variante silencieuse pour les champs de création (`overrides`) : une photo invalide est
    simplement ignorée, elle ne fait pas échouer la création de tout un projet. La route
    dédiée, elle, répond 400 avec la raison. */
export function parsePhoto(value: unknown): string | null {
  return checkPhoto(value).ok ? (value as string).trim() : null;
}

/** Les octets bruts, pour les envoyer en multipart au fournisseur d'images. */
export function photoBytes(dataUri: string): { bytes: Buffer; mime: string } | null {
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUri);
  return m ? { bytes: Buffer.from(m[2]!, "base64"), mime: m[1]! } : null;
}
