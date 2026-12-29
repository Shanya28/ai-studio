/**
 * Photos générées pour chaque projet, via l'API Gemini (Google), modèle Gemini 3.1 Flash
 * Image (« Nano Banana »), avec la même clé que les textes (GEMINI_API_KEY). Choisi parce
 * qu'il sait écrire du texte lisible sur une image (le nom dans un logo), là où FLUX, utilisé
 * avant via Cloudflare, ne savait pas et tombait souvent sur un quota épuisé.
 *
 * Facturé à l'image selon la taille (ai.google.dev/gemini-api/docs/pricing, 28 septembre
 * 2026) : 0,045 $ en 512, 0,067 $ en 1K, pas de palier gratuit pour les images. Chaque photo
 * est inscrite au journal des appels (ai_calls, module `image:<clé>`) avec ce coût. Toutes
 * les photos portent le filigrane invisible SynthID de Google.
 *
 * Il n'y a pas de dessin SVG de secours : sans clé, sur une erreur réseau ou un refus,
 * generateImage() renvoie null, le projet est créé quand même et l'interface affiche
 * « Photo non générée » avec un bouton Régénérer (voir frontend/src/lib/photo.ts). La photo est
 * un contenu à part entière, jamais remplacé par une illustration générique ni une image de banque.
 */
import { env, imageMode } from "../env.js";
import { geminiCall, recordUsage, budgetExhausted, userBudgetExhausted } from "./client.js";
// Import de type seulement : effacé à la compilation, donc pas de cycle réel avec orchestrator.ts.
import type { Project } from "./orchestrator.js";

export interface GeneratedImage {
  url: string;
}

/** square : produit, visuel Instagram, ambiance, logo. large : l'image mise en avant, le packaging. */
export type ImageSize = "square" | "large";
const SIZES: Record<ImageSize, { aspectRatio: string; imageSize: "512" | "1K" }> = {
  square: { aspectRatio: "1:1", imageSize: "512" },
  large: { aspectRatio: "1:1", imageSize: "1K" },
};

/** Prix par image et par taille, en dollars, ajustables sans toucher au reste. */
const IMAGE_PRICE: Record<string, Record<"512" | "1K", number>> = {
  "gemini-3.1-flash-image": { "512": 0.045, "1K": 0.067 },
  "gemini-3.1-flash-lite-image": { "512": 0.0336, "1K": 0.0336 },
};
export const imageCost = (model: string, size: ImageSize) =>
  (IMAGE_PRICE[model] ?? IMAGE_PRICE["gemini-3.1-flash-image"]!)[SIZES[size].imageSize];

/** Pure et testable sans réseau : la photo est la première partie `inlineData` de la réponse
    (le modèle peut aussi renvoyer une phrase en texte à côté, ignorée). */
export function parseImageResponse(body: any): GeneratedImage | null {
  const parts: any[] = body?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.map((p) => p?.inlineData ?? p?.inline_data).find((d) => typeof d?.data === "string" && d.data.length > 0);
  if (!inline) return null;
  return { url: `data:${inline.mimeType ?? inline.mime_type ?? "image/png"};base64,${inline.data}` };
}

/** Pour le journal des appels : quelle photo, pour qui. Facultatif (le script des photos
    fixes de l'interface n'a pas d'utilisatrice). */
export interface ImageCallInfo { key?: string; userId?: string }

export async function generateImage(prompt: string, size: ImageSize = "square", info: ImageCallInfo = {}): Promise<GeneratedImage | null> {
  if (imageMode !== "gemini") return null;
  // Coupe-circuit (ai/client.ts) : la case affiche « Photo non générée » avec son bouton Régénérer.
  if (budgetExhausted() || userBudgetExhausted(info.userId)) return null;
  const started = Date.now();
  try {
    const res = await geminiCall(env.imageModel, {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: SIZES[size] },
    });
    const image = parseImageResponse(res);
    const u = res.usageMetadata ?? {};
    recordUsage({
      module: `image:${info.key ?? "static"}`, ms: Date.now() - started,
      inputTokens: u.promptTokenCount ?? 0, outputTokens: u.candidatesTokenCount ?? 0,
      // Une photo refusée (filtre de sécurité, réponse sans image) n'est pas facturée comme une image.
      costUsd: image ? imageCost(env.imageModel, size) : 0, repaired: false, failed: !image, userId: info.userId,
    });
    if (!image) console.error(`Aucune photo renvoyée par Gemini (${res.candidates?.[0]?.finishReason ?? "sans motif"})`);
    return image;
  } catch (err) {
    console.error("Génération d'image échouée :", err);
    recordUsage({ module: `image:${info.key ?? "static"}`, ms: Date.now() - started, inputTokens: 0, outputTokens: 0, costUsd: 0, repaired: false, failed: true, userId: info.userId });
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

/** Tout est formulé positivement (surfaces unies, étiquettes vierges) : écrit pour FLUX, qui
    ne comprenait pas les négations (« sans texte » le poussait à en dessiner), et gardé avec
    Gemini parce qu'une consigne positive reste la plus sûre. Le texte des cartes
    de logo est posé par l'interface (frontend/src/lib/cards.ts). Pour la même raison, le packaging ne reprend que les noms des articles, jamais leurs détails
    (« message manuscrit », « monogramme », « nom brodé ») qui réclament du lettrage. */
const STYLE = "Photographie éditoriale, lumière naturelle douce, décor et objets uniquement, surfaces unies.";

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

/* ---------- Plan d'images d'un projet ---------- */

export interface PlannedImage { key: string; prompt: string; size: ImageSize }

const BRAND_TYPE_WORDS: Record<string, string> = {
  bijoux: "bijoux", mode: "vêtements et accessoires", beaute: "soins et maquillage",
  food: "pâtisserie et traiteur", deco: "décoration et objets", digital: "contenu et services en ligne",
};

const typeWords = (p: Project) => (p.type ? BRAND_TYPE_WORDS[p.type] ?? null : null);

/** Les photos qu'un projet doit avoir, déduites des modules texte déjà générés et validés :
    un module absent (échec) ne produit simplement aucune photo. Fonction pure : ce qui est
    réellement généré dépend ensuite de ce qui manque dans modules.images. */
export function imagePlan(p: Project): PlannedImage[] {
  const m = p.modules, type = typeWords(p), plan: PlannedImage[] = [];
  if (m.packaging) plan.push({ key: "packaging", prompt: packagingPrompt(m.packaging, p.palette), size: "large" });
  if (m.products?.products?.[0]) plan.push({ key: "product", prompt: productPrompt(m.products.products[0], type, p.palette), size: "square" });
  if (m.social) plan.push({ key: "social", prompt: socialPrompt(m.social, type, p.palette), size: "square" });
  if (m.visual) plan.push({ key: "brand", prompt: brandPrompt(m.visual, type, p.palette), size: "square" });
  return plan;
}

/** Quelles photos deviennent fausses quand un module texte est régénéré : le packaging suit ses
    articles, l'ambiance et le logo la direction visuelle... Un changement de palette
    (op setPalette) invalide tout, voir orchestrator.ts. */
export const IMAGE_KEYS_BY_MODULE: Record<string, string[]> = {
  packaging: ["packaging"],
  products: ["product"],
  social: ["social"],
  visual: ["brand", "logo"],
};

/* ---------- À la demande : le logo, qui porte du texte ----------
   Gemini sait écrire dans une image (FLUX ne savait pas) : un vrai logo. Jamais généré d'office :
   la créatrice appuie sur le bouton (regenerate "image:logo"), c'est elle qui choisit de dépenser.
   Le nom est donné entre guillemets, à recopier tel quel ; une faute reste possible, d'où le
   bouton pour en refaire un. Ce n'est pas un fichier vectoriel : une image pour l'écran. */
const LOGO_KIND: Record<string, string> = {
  wordmark: "le nom seul, dessiné en lettres soignées",
  monogramme: "les initiales entrelacées dans un cadre élégant, avec le nom écrit en dessous",
  embleme: "un petit symbole simple et lisible au-dessus du nom",
};

export function logoPrompt(name: string, visual: { logo?: string; direction?: string; typo?: string[] } | undefined, brandType: string | null, palette: string): string {
  const kind = LOGO_KIND[visual?.logo ?? "wordmark"] ?? LOGO_KIND.wordmark;
  const typo = visual?.typo?.[0] ? ` Typographie : ${visual.typo[0]}.` : "";
  return `Logo de marque${brandType ? ` (${brandType})` : ""} pour « ${name} » : ${kind}. Écris uniquement le nom « ${name} », orthographié exactement ainsi, une seule fois.${typo} ${visual?.direction ?? ""} Couleurs : ${paletteWords(palette)}. Logo centré sur un fond uni clair, design plat et net, comme un fichier de logo prêt à poser sur Instagram.`;
}

/** Les images à la demande qu'un projet peut avoir. */
export function onDemandPlan(p: Project): PlannedImage[] {
  if (!p.modules.visual) return [];
  return [{ key: "logo", prompt: logoPrompt(p.title, p.modules.visual, typeWords(p), p.palette), size: "square" }];
}

/**
 * Génère en parallèle les photos du plan qui n'existent pas encore (clé absente de
 * modules.images), ou seulement celles de `only`. Une photo refusée est posée à null, jamais
 * retentée toute seule : c'est l'utilisatrice qui relance depuis l'interface, pour ne pas
 * vider le quota en boucle sur un projet qui échoue.
 */
export async function attachImages(p: Project, only?: string[]) {
  const images: Record<string, GeneratedImage | null> = p.modules.images ?? {};
  // Les images à la demande ne partent que nommées (only), jamais à la création.
  const plan = only ? [...imagePlan(p), ...onDemandPlan(p)] : imagePlan(p);
  const wanted = plan.filter((img) => only ? only.includes(img.key) : !(img.key in images));
  const results = await Promise.all(wanted.map((img) => generateImage(img.prompt, img.size, { key: img.key, userId: p.userId })));
  wanted.forEach((img, i) => { images[img.key] = results[i] ?? null; });
  p.modules.images = images;
}
