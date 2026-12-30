/**
 * Lecture d'une photo choisie par l'utilisatrice (la vraie photo d'une pièce) et réduction
 * dans le navigateur avant l'envoi.
 *
 * Réduire ici n'est pas du confort : une photo de téléphone fait 3 000 px et plusieurs méga,
 * le fournisseur d'images exige des images d'entrée plus petites que 512×512 et le serveur
 * refuse au-delà de 480 px / 150 ko (backend/src/domain/imageInput.ts, mêmes bornes reprises
 * ci-dessous). Sans cette étape, toute photo prise au téléphone serait refusée.
 *
 * Le serveur revérifie tout : ces bornes-ci servent à envoyer quelque chose d'acceptable,
 * jamais de garantie. Rien ne quitte le navigateur avant que l'utilisatrice valide le wizard
 * ou choisisse la photo sur un projet existant.
 */

/** Miroir de MAX_PHOTO_SIDE et MAX_PHOTO_BYTES côté serveur. */
export const MAX_SIDE = 480;
export const MAX_BYTES = 150_000;
/** Couverture de la boutique, vue en grand : miroir de COVER_LIMITS (backend/src/domain/shop.ts). */
export const COVER_MAX = { side: 1200, bytes: 170_000 };

/** Dimensions de sortie : le plus grand côté ramené à `max`, les proportions gardées, jamais
    d'agrandissement (une photo déjà petite reste telle quelle). Au moins 1 px de chaque côté,
    sinon un panorama extrême donnerait une hauteur nulle et un canvas invalide. */
export function fitPhoto(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const ratio = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Poids réel d'une URI data, en octets décodés : c'est ce que le serveur mesure, pas la
    longueur de la chaîne base64 (un tiers plus longue). */
export function dataUriBytes(uri: string): number {
  const b64 = uri.slice(uri.indexOf(",") + 1);
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

/** Qualités JPEG tentées dans l'ordre : la première qui tient sous MAX_BYTES est gardée.
    Une main sur fond simple passe presque toujours à 0,82 ; les paliers suivants existent
    pour les photos très texturées, où une qualité fixe dépasserait la limite. */
const QUALITIES = [0.82, 0.7, 0.58, 0.45];

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Photo illisible, essaie une autre image"));
    img.src = url;
  });
}

const readAsDataUrl = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Photo illisible, essaie une autre image"));
    reader.readAsDataURL(file);
  });

/**
 * Fichier choisi → URI data JPEG prête à envoyer. Lève une Error au message affichable si le
 * fichier n'est pas une image exploitable ou si même la qualité la plus basse dépasse la
 * limite (photo immense et très détaillée) : mieux vaut le dire que de laisser partir une
 * requête que le serveur refusera.
 */
export async function readPhotoFile(file: File, max: { side: number; bytes: number } = { side: MAX_SIDE, bytes: MAX_BYTES }): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choisis une image (JPEG ou PNG)");
  const img = await loadImage(await readAsDataUrl(file));
  const size = fitPhoto(img.naturalWidth || img.width, img.naturalHeight || img.height, max.side);
  const canvas = document.createElement("canvas");
  canvas.width = size.width; canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Ton navigateur ne peut pas préparer cette photo");
  ctx.drawImage(img, 0, 0, size.width, size.height);
  for (const q of QUALITIES) {
    const uri = canvas.toDataURL("image/jpeg", q);
    if (dataUriBytes(uri) <= max.bytes) return uri;
  }
  throw new Error("Photo trop lourde même réduite, essaie une photo plus simple");
}

/** Carré recadré dans une photo de largeur w et hauteur h : le plus grand possible. Une photo en
    hauteur est coupée vers le haut (un tiers au-dessus, deux tiers en dessous), parce que le
    visage d'un portrait est rarement au milieu : couper au centre lui retirait le haut de la
    tête. Une photo en largeur est coupée au centre. */
export function avatarCrop(w: number, h: number): { sx: number; sy: number; side: number } {
  const side = Math.min(w, h);
  return { sx: Math.round((w - side) / 2), sy: h > w ? Math.round((h - side) / 3) : 0, side };
}

/** Photo de profil : 144 px de côté (net sur un écran deux fois plus dense que le médaillon
    de 68 px) et 12 ko au plus. Elle vit dans les préférences du compte, que le serveur borne
    (auth.routes.ts) : la réduction des photos de main (480 px, 150 ko) les dépassait, d'où la
    « requête invalide » après l'affichage. */
export const AVATAR_SIDE = 144;
export const AVATAR_BYTES = 12_000;

export async function readAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choisis une image (JPEG ou PNG)");
  const img = await loadImage(await readAsDataUrl(file));
  const { sx, sy, side } = avatarCrop(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIDE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Ton navigateur ne peut pas préparer cette photo");
  ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE);
  for (const q of [0.85, 0.75, 0.6, 0.45]) {
    const uri = canvas.toDataURL("image/jpeg", q);
    if (dataUriBytes(uri) <= AVATAR_BYTES) return uri;
  }
  throw new Error("Photo trop détaillée, essaie une autre photo");
}
