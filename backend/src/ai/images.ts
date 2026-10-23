/**
 * Photos générées pour chaque projet, via l'API Gemini (Google), modèle Gemini 3.1 Flash
 * Image (« Nano Banana »), avec la même clé que les textes (GEMINI_API_KEY). Choisi parce
 * qu'il sait écrire du texte lisible sur une image et retoucher une photo fournie (la main de
 * l'utilisatrice pour le nail art), là où FLUX, utilisé avant via Cloudflare, ne savait faire
 * ni l'un ni l'autre et tombait souvent sur un quota épuisé.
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
import { nailShapeWords, type NailShape } from "../domain/beautyNails.js";
import { photoBytes } from "../domain/imageInput.js";

export interface GeneratedImage {
  url: string;
}

/** square : vignettes de moodboard, produits, ongles. portrait : fond d'invitation. large :
    l'image mise en avant d'un projet, packaging ou moodboard principal. */
export type ImageSize = "square" | "portrait" | "large";
const SIZES: Record<ImageSize, { aspectRatio: string; imageSize: "512" | "1K" }> = {
  square: { aspectRatio: "1:1", imageSize: "512" },
  portrait: { aspectRatio: "2:3", imageSize: "512" },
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

/**
 * `reference` est une photo envoyée par l'utilisatrice (URI data déjà validée par
 * domain/imageInput.ts) donnée au modèle en image d'entrée : il retouche alors cette photo au
 * lieu d'en inventer une (aujourd'hui : sa main, pour le nail art). Une référence illisible
 * est ignorée au lieu de faire échouer l'appel : mieux vaut la photo sur des mains génériques
 * que pas de photo du tout.
 */
export async function generateImage(prompt: string, size: ImageSize = "square", reference?: string | null, info: ImageCallInfo = {}): Promise<GeneratedImage | null> {
  if (imageMode !== "gemini") return null;
  // Coupe-circuit (ai/client.ts) : la case affiche « Photo non générée » avec son bouton Régénérer.
  if (budgetExhausted() || userBudgetExhausted(info.userId)) return null;
  const started = Date.now();
  const ref = reference ? photoBytes(reference) : null;
  const parts: any[] = [{ text: prompt }];
  if (ref) parts.push({ inlineData: { mimeType: ref.mime, data: ref.bytes.toString("base64") } });
  try {
    const res = await geminiCall(env.imageModel, {
      contents: [{ role: "user", parts }],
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

/** Tout est formulé positivement (surfaces unies, étiquettes vierges) : écrit pour FLUX, qui
    ne comprenait pas les négations (« sans texte » le poussait à en dessiner), et gardé avec
    Gemini parce qu'une consigne positive reste la plus sûre. Le texte des cartes d'invitation
    et de logo est toujours posé par l'interface (frontend/src/lib/cards.ts). Pour la même
    raison, le packaging ne reprend que les noms des articles, jamais leurs détails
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
    catalogue. La forme passe aussi en clair pour que le modèle d'image la respecte même si la description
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

/** Étude de cas : avec sa capture d'écran en image d'entrée, le modèle la pose sur un écran au
    lieu d'inventer une interface (même logique de retouche que nailPrompt). Sans capture, un
    écran à l'interface abstraite plutôt qu'une fausse application qui passerait pour la sienne. */
export function mockupPrompt(story: { titre: string }, palette: string, onCapture = false): string {
  if (onCapture) {
    return `Pose cette capture d'écran sur l'écran d'un ordinateur portable ouvert, posé sur un bureau clair et rangé, avec un carnet fermé et une plante. Garde le contenu de la capture exactement tel quel, net et lisible. Couleurs dominantes du décor : ${paletteWords(palette)}. Photographie produit, lumière naturelle douce.`;
  }
  return `Ordinateur portable ouvert sur un bureau clair et rangé, l'écran montre une interface d'application sobre faite de formes abstraites et de blocs de couleur, carnet fermé et plante à côté. Projet : ${story.titre}. Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

/** Entretien ou candidature : l'espace de travail de la préparation, sans personne ni écran lisible. */
export function deskPrompt(poste: string | null, palette: string, what = "un entretien"): string {
  return `Espace de travail pour préparer ${what}${poste ? ` de ${poste.toLowerCase()}` : ""} : ordinateur portable fermé, carnet fermé et stylo, tasse de thé, lumière douce du matin sur un bureau en bois clair. Couleurs dominantes : ${paletteWords(palette)}. ${STYLE}`;
}

/** Pagne commun d'une cérémonie : le tissu seul, plié et déroulé, pour le montrer à une
    vendeuse ou à la famille. Le motif vient de la description du modèle. */
export function pagnePrompt(pagne: { tissu: string; description: string }, palette: string): string {
  return `Pièce de tissu ${pagne.tissu.toLowerCase()} pliée et en partie déroulée sur une table en bois clair, gros plan sur le motif : ${pagne.description} Lumière naturelle douce. Couleurs dominantes : ${paletteWords(palette)}. Photographie textile professionnelle.`;
}

/* ---------- Plan d'images d'un projet ---------- */

/** `reference` : la photo de l'utilisatrice à donner au modèle en image d'entrée pour cette
    photo-là (sa main sur les clés nail*, sa capture d'écran sur mockup). Absente partout ailleurs. */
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
    if (m.pagne) plan.push({ key: "pagne", prompt: pagnePrompt(m.pagne, p.palette), size: "square" });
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
  if (p.studio === "tech") {
    const capture = p.techCapture ?? undefined;
    if (m.story) plan.push({ key: "mockup", prompt: mockupPrompt(m.story, p.palette, !!capture), size: "large", reference: capture });
    if (m.skills) plan.push({ key: "desk", prompt: deskPrompt(p.techPoste, p.palette), size: "square" });
    if (m.cv) plan.push({ key: "desk", prompt: deskPrompt(p.techPoste, p.palette, "une candidature"), size: "square" });
  }
  return plan;
}

/** Quelles photos deviennent fausses quand un module texte est régénéré : le moodboard suit
    le thème et les vignettes, le packaging ses articles, les ongles le module looks... Un
    changement de palette (op setPalette) invalide tout, voir orchestrator.ts. */
export const IMAGE_KEYS_BY_MODULE: Record<string, string[]> = {
  theme: ["mood0", "mood1", "mood2", "mood3", "invitation", "carte"],
  invitation: ["carte"],
  mood: ["mood0", "mood1", "mood2", "mood3"],
  packaging: ["packaging"],
  products: ["product"],
  social: ["social"],
  visual: ["brand", "logo"],
  looks: ["nail0", "nail1", "look"],
  story: ["mockup"],
  pagne: ["pagne"],
};

/* ---------- À la demande : images qui portent du texte ----------
   Gemini sait écrire dans une image (FLUX ne savait pas) : un vrai logo et une carte
   d'invitation complète. Jamais générées d'office : la créatrice ou l'organisatrice appuie sur
   le bouton (regenerate "image:logo" ou "image:carte"), c'est elle qui choisit de dépenser.
   Le texte est donné entre guillemets, à recopier tel quel ; une faute reste possible, d'où le
   bouton pour en refaire une. Ce n'est pas un fichier vectoriel : une image pour l'écran. */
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

export function invitationCardPrompt(lines: string[], theme: { concept: string } | undefined, palette: string): string {
  const text = lines.filter(Boolean).map((l) => `« ${l} »`).join(", puis ");
  return `Carte d'invitation complète, format portrait, prête à envoyer sur WhatsApp. Écris exactement ces lignes, en français, dans cet ordre, centrées, et aucun autre texte : ${text}. Belle typographie lisible, le titre plus grand que le reste. Décor de papeterie de fête autour du texte : ${theme?.concept ?? "élégant et chaleureux"} Couleurs : ${paletteWords(palette)}. Vue de face, la carte occupe toute l'image.`;
}

const FR_DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const FR_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « samedi 13 décembre 2026 · 19 h » : écrit par le serveur, jamais laissé au modèle d'image. */
export function frDateLine(date: string | null | undefined, time: string | null | undefined): string {
  const m = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;
  const d = m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)) : null;
  const day = d ? `${FR_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${FR_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : "";
  const t = time && /^\d{2}:\d{2}$/.test(time) ? time.replace(/^0?(\d+):(\d{2})$/, (_s, h, mm) => (mm === "00" ? `${h} h` : `${h} h ${mm}`)) : "";
  return [day, t].filter(Boolean).join(" · ");
}

/** Les images à la demande qu'un projet peut avoir. */
export function onDemandPlan(p: Project): PlannedImage[] {
  const m = p.modules, plan: PlannedImage[] = [];
  if (p.studio === "brand" && m.visual) {
    const type = p.type ? BRAND_TYPE_WORDS[p.type] ?? null : null;
    plan.push({ key: "logo", prompt: logoPrompt(p.title, m.visual, type, p.palette), size: "square" });
  }
  if (p.studio === "event" && m.theme) {
    const inv = m.invitation ?? {};
    plan.push({ key: "carte", size: "portrait",
      prompt: invitationCardPrompt([inv.line1, p.title, frDateLine(p.date, p.time), p.place ?? "", inv.line5], m.theme, p.palette) });
  }
  return plan;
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
  const results = await Promise.all(wanted.map((img) => generateImage(img.prompt, img.size, img.reference, { key: img.key, userId: p.userId })));
  wanted.forEach((img, i) => { images[img.key] = results[i] ?? null; });
  p.modules.images = images;
}
