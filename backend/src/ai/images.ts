/**
 * Photos générées pour chaque projet, via Cloudflare Workers AI, modèle FLUX.2 [klein] 4B
 * (Black Forest Labs, open weights). Anthropic ne génère pas d'images, d'où ce second
 * fournisseur, activé uniquement si CLOUDFLARE_ACCOUNT_ID et CLOUDFLARE_API_TOKEN sont
 * renseignés. Choisi pour son palier gratuit récurrent (10 000 neurons par jour) et parce que
 * Cloudflare n'entraîne pas ses modèles sur les données envoyées ni ne les conserve.
 *
 * Tarif klein 4B : 26,05 neurons par tuile de 512×512 en sortie, sans coût par étape (contre
 * 172,8 neurons l'image 1024×1024 avec FLUX.1 schnell, qui ne connaît pas non plus width/height).
 * Une photo 512×512 coûte donc 26 neurons (environ 384 par jour), une 512×768 en coûte 52 et une
 * 1024×1024 en coûte 104. Toutes les photos d'un projet partent en parallèle.
 *
 * Il n'y a plus de dessin SVG de secours : sans identifiants, sur une erreur réseau ou un quota
 * épuisé, generateImage() renvoie null, le projet est créé quand même et l'interface affiche
 * « Photo non générée » avec un bouton Régénérer (voir frontend/src/lib/photo.ts). La photo est
 * un contenu à part entière, jamais remplacé par une illustration générique ni une image de banque.
 */
import { env } from "../env.js";
// Import de type seulement : effacé à la compilation, donc pas de cycle réel avec orchestrator.ts.
import type { Project } from "./orchestrator.js";
import { nailShapeWords, type NailShape } from "../domain/beautyNails.js";
import { photoBytes } from "../domain/imageInput.js";

export interface GeneratedImage {
  url: string;
}

/** square : vignettes de moodboard, produits, ongles (26 neurons). portrait : fond d'invitation
    (52). large : l'image mise en avant d'un projet, packaging ou moodboard principal (104). */
export type ImageSize = "square" | "portrait" | "large";
const SIZES: Record<ImageSize, { width: number; height: number }> = {
  square: { width: 512, height: 512 },
  portrait: { width: 512, height: 768 },
  large: { width: 1024, height: 1024 },
};

const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const imagesUrl = (accountId: string) => `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`;

/** Pure et testable sans réseau : ce que fetch() renvoie une fois décodé. Le type MIME est lu
    dans les premiers octets (JPEG commence par /9j/ en base64, PNG par iVBOR) : la doc du modèle
    dit seulement « image en base64 » sans préciser le format. */
export function parseImageResponse(body: { result?: { image?: string } }): GeneratedImage | null {
  const image = body.result?.image;
  if (typeof image !== "string" || image.length === 0) return null;
  const mime = image.startsWith("iVBOR") ? "image/png" : image.startsWith("UklGR") ? "image/webp" : "image/jpeg";
  return { url: `data:${mime};base64,${image}` };
}

/**
 * `reference` est une photo envoyée par l'utilisatrice (URI data déjà validée par
 * domain/imageInput.ts) donnée au modèle en image d'entrée : FLUX.2 klein accepte jusqu'à
 * quatre champs binaires `input_image_0..3`, chacun plus petit que 512×512, et peint alors sur
 * cette photo au lieu d'en inventer une (aujourd'hui : sa main, pour le nail art). Une
 * référence illisible est ignorée au lieu de faire échouer l'appel : mieux vaut la photo sur
 * des mains génériques que pas de photo du tout.
 */
export async function generateImage(prompt: string, size: ImageSize = "square", reference?: string | null): Promise<GeneratedImage | null> {
  if (!env.cloudflareAccountId || !env.cloudflareApiToken) return null;
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(SIZES[size].width));
  form.append("height", String(SIZES[size].height));
  const ref = reference ? photoBytes(reference) : null;
  // Copiée dans un Uint8Array simple : un Buffer Node porte un ArrayBufferLike que le type
  // de Blob n'accepte pas, et la copie est négligeable à 150 ko.
  if (ref) form.append("input_image_0", new Blob([new Uint8Array(ref.bytes)], { type: ref.mime }), "reference");
  try {
    const res = await fetch(imagesUrl(env.cloudflareAccountId), {
      method: "POST",
      headers: { Authorization: `Bearer ${env.cloudflareApiToken}` },
      body: form,
    });
    if (!res.ok) {
      console.error(`Génération d'image refusée par Cloudflare (${res.status}) : ${await res.text().catch(() => "")}`);
      return null;
    }
    return parseImageResponse(await res.json());
  } catch (err) {
    console.error("Génération d'image échouée :", err);
    return null;
  }
}

/* ---------- Prompts ---------- */

/** Nuances lisibles par un modèle d'image pour chaque clé de palette (miroir de
    frontend/src/lib/palettes.ts) : la clé brute, « rose-or », ne décrit rien. */
const PALETTE_WORDS: Record<string, string> = {
  "rose-argent": "rose poudré, argent, bois de rose",
  "rose-or": "blush, beige doré, or chaud",
  "sauge": "vert sauge, crème, beige",
  "bordeaux": "bordeaux, champagne, prune",
  "lavande": "lavande, perle, mauve",
};
export const paletteWords = (key: string) => PALETTE_WORDS[key] ?? key;

/** Ce que représente chaque type de vignette de moodboard (MoodSchema.kind), en mots que le
    modèle d'image comprend, plutôt que la clé technique « drape » ou « jewels ». */
const MOOD_KIND_WORDS: Record<string, string> = {
  table: "table dressée, nappe, vaisselle, bougies fines",
  cake: "gâteau de fête décoré, posé sur un présentoir",
  flowers: "composition florale fraîche",
  lights: "guirlandes lumineuses et bougies dans une pièce tamisée",
  drape: "drapés de tissu léger et voilages",
  balloons: "arche de ballons et décoration de fête",
  jewels: "bijoux et accessoires posés à plat",
};

/** Tout est formulé positivement (surfaces unies, étiquettes vierges) : les modèles FLUX ne
    comprennent pas les négations, écrire « sans texte » les pousse plutôt à en dessiner. Pour
    la même raison, le packaging ne reprend que les noms des articles, jamais leurs détails
    (« message manuscrit », « monogramme », « nom brodé ») qui réclament du lettrage. */
const STYLE = "Photographie éditoriale, lumière naturelle douce, décor et objets uniquement, surfaces unies.";

export function moodTilePrompt(theme: { concept: string; lighting: string }, tile: { kind: string; note?: string }, palette: string): string {
  const subject = MOOD_KIND_WORDS[tile.kind] ?? tile.kind;
  return `${subject}. ${tile.note ?? ""} ${theme.concept} ${theme.lighting} Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

/** Fond de carte d'invitation : le texte est posé par l'interface par-dessus (voir
    frontend/src/lib/svg.ts), donc le centre doit rester calme et peu contrasté. */
export function invitationPrompt(theme: { concept: string }, palette: string): string {
  return `Arrière-plan de papeterie de fête, texture de papier fin, fleurs et feuillages délicats sur les bords, centre uni et calme. ${theme.concept} Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

export function packagingPrompt(packaging: { items: { name: string }[] }, palette: string): string {
  const items = packaging.items.map((i) => i.name.toLowerCase()).join(", ");
  return `Packaging soigné posé à plat, composé de : ${items}. Couleurs dominantes : ${paletteWords(palette)}. Photographie produit, fond neutre, surfaces unies et étiquettes vierges, matières mates (kraft, coton, papier de soie).`;
}

export function productPrompt(product: { name: string }, brandType: string | null, palette: string): string {
  return `Photo produit de ${product.name.toLowerCase()}${brandType ? ` (${brandType})` : ""}, posé sur un socle, fond de studio uni. Couleurs dominantes : ${paletteWords(palette)}. Photographie produit professionnelle, lumière douce, étiquettes vierges.`;
}

export function socialPrompt(social: { calendar: { idea: string }[] }, brandType: string | null, palette: string): string {
  const idea = social.calendar[0]?.idea ?? "présentation de la marque";
  return `Visuel de publication Instagram pour une marque${brandType ? ` de ${brandType}` : ""} : ${idea}. Mise en scène lifestyle, objets et matières, cadrage carré. Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

export function brandPrompt(visual: { direction: string }, brandType: string | null, palette: string): string {
  return `Image d'ambiance de marque${brandType ? ` (${brandType})` : ""} : ${visual.direction} Matières, textures et lumière, centre calme et uni. Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

/** Anciens projets seulement : le module looks portait un motif fermé au lieu d'une
    description (voir LooksSchema). */
const LEGACY_NAIL_STYLE_WORDS: Record<string, string> = {
  french: "french manucure fine",
  dots: "petits points délicats",
  fleur: "motif floral peint à la main",
  diag: "ligne diagonale graphique",
};
export interface NailConcept { name: string; desc?: string; style?: string }
/** La description vient du modèle, écrite à partir de l'envie de l'utilisatrice (« style
    soleil ») et de la forme de ses ongles : c'est elle qui fait la photo, pas un motif de
    catalogue. La forme passe aussi en clair pour que FLUX la respecte même si la description
    l'omet.

    `onPhoto` change la nature de la demande : avec la photo de sa main en image d'entrée, le
    modèle ne compose plus une scène, il repeint celle qu'on lui donne. Le prompt devient donc
    une consigne de retouche (garder la main, changer les ongles) ; décrire à nouveau « gros
    plan de mains » pousserait au contraire le modèle à inventer d'autres mains. */
export function nailPrompt(nail: NailConcept, palette: string, shape: NailShape | null = null, onPhoto = false): string {
  const detail = nail.desc ?? (nail.style ? LEGACY_NAIL_STYLE_WORDS[nail.style] ?? nail.style : nail.name);
  if (onPhoto) {
    return `Repeins les ongles de cette main, nail art « ${nail.name} » : ${detail} Garde la main, la peau, la pose et le fond exactement tels quels, ${nailShapeWords(shape)}. Couleurs dominantes : ${paletteWords(palette)}. Photographie beauté professionnelle.`;
  }
  return `Gros plan de mains soignées, ${nailShapeWords(shape)}, nail art « ${nail.name} » : ${detail} Peau noire, lumière douce, fond uni. Couleurs dominantes : ${paletteWords(palette)}. Photographie beauté professionnelle.`;
}

export function lookPrompt(look: { name: string; desc: string }, palette: string): string {
  return `Portrait beauté d'une jeune femme noire, maquillage « ${look.name} » : ${look.desc} Lumière naturelle douce, fond uni, cadrage épaules. Couleurs dominantes : ${paletteWords(palette)}. Photographie éditoriale.`;
}

/* ---------- Plan d'images d'un projet ---------- */

/** `reference` : la photo de l'utilisatrice à donner au modèle en image d'entrée pour cette
    photo-là (aujourd'hui sa main, sur les seules clés nail*). Absente partout ailleurs. */
export interface PlannedImage { key: string; prompt: string; size: ImageSize; reference?: string }

const BRAND_TYPE_WORDS: Record<string, string> = {
  bijoux: "bijoux", mode: "vêtements et accessoires", beaute: "soins et maquillage",
  food: "pâtisserie et traiteur", deco: "décoration et objets", digital: "contenu et services en ligne",
};

/** Les photos qu'un projet doit avoir, déduites des modules texte déjà générés et validés :
    un module absent (échec, focus Beauty étroit) ne produit simplement aucune photo. Fonction
    pure : ce qui est réellement généré dépend ensuite de ce qui manque dans modules.images. */
export function imagePlan(p: Project): PlannedImage[] {
  const m = p.modules, plan: PlannedImage[] = [];
  if (p.studio === "event") {
    if (m.theme && m.mood) {
      (m.mood.tiles as { kind: string; note?: string }[]).slice(0, 4).forEach((tile, i) => {
        plan.push({ key: `mood${i}`, prompt: moodTilePrompt(m.theme, tile, p.palette), size: i === 0 ? "large" : "square" });
      });
    }
    if (m.theme) plan.push({ key: "invitation", prompt: invitationPrompt(m.theme, p.palette), size: "portrait" });
  }
  if (p.studio === "brand") {
    const type = p.type ? BRAND_TYPE_WORDS[p.type] ?? null : null;
    if (m.packaging) plan.push({ key: "packaging", prompt: packagingPrompt(m.packaging, p.palette), size: "large" });
    if (m.products?.products?.[0]) plan.push({ key: "product", prompt: productPrompt(m.products.products[0], type, p.palette), size: "square" });
    if (m.social) plan.push({ key: "social", prompt: socialPrompt(m.social, type, p.palette), size: "square" });
    if (m.visual) plan.push({ key: "brand", prompt: brandPrompt(m.visual, type, p.palette), size: "square" });
  }
  if (p.studio === "beauty" && m.looks) {
    (m.looks.nails as NailConcept[]).slice(0, 2).forEach((nail, i) => {
      const photo = p.onglesPhoto ?? undefined;
      plan.push({ key: `nail${i}`, prompt: nailPrompt(nail, p.palette, p.onglesForme, !!photo), size: "square", reference: photo });
    });
    if (m.looks.looks?.[0]) plan.push({ key: "look", prompt: lookPrompt(m.looks.looks[0], p.palette), size: "square" });
  }
  return plan;
}

/** Quelles photos deviennent fausses quand un module texte est régénéré : le moodboard suit
    le thème et les vignettes, le packaging ses articles, les ongles le module looks... Un
    changement de palette (op setPalette) invalide tout, voir orchestrator.ts. */
export const IMAGE_KEYS_BY_MODULE: Record<string, string[]> = {
  theme: ["mood0", "mood1", "mood2", "mood3", "invitation"],
  mood: ["mood0", "mood1", "mood2", "mood3"],
  packaging: ["packaging"],
  products: ["product"],
  social: ["social"],
  visual: ["brand"],
  looks: ["nail0", "nail1", "look"],
};

/**
 * Génère en parallèle les photos du plan qui n'existent pas encore (clé absente de
 * modules.images), ou seulement celles de `only`. Une photo refusée est posée à null, jamais
 * retentée toute seule : c'est l'utilisatrice qui relance depuis l'interface, pour ne pas
 * vider le quota en boucle sur un projet qui échoue.
 */
export async function attachImages(p: Project, only?: string[]) {
  const images: Record<string, GeneratedImage | null> = p.modules.images ?? {};
  const wanted = imagePlan(p).filter((img) => only ? only.includes(img.key) : !(img.key in images));
  const results = await Promise.all(wanted.map((img) => generateImage(img.prompt, img.size, img.reference)));
  wanted.forEach((img, i) => { images[img.key] = results[i] ?? null; });
  p.modules.images = images;
}
