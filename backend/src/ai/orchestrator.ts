import type { ShopSettings } from "../domain/shop.js";
import { randomBytes } from "crypto";
import { generate, AiError, tagUsage } from "./client.js";
import * as S from "./schemas.js";
import { BRIEF_SYSTEM, briefUser } from "./prompts/brief.js";
import { BRAND_PROMPTS } from "./prompts/brand.js";
import { ASSISTANT_SYSTEM, assistantUser } from "./prompts/assistant.js";
import { briefContext } from "./prompts/common.js";
import { progress, slugify } from "../domain/progress.js";
import { attachImages, imagePlan, onDemandPlan, IMAGE_KEYS_BY_MODULE } from "./images.js";

export type Project = {
  id: string;
  userId: string;
  /** Toujours "brand" depuis le 29 décembre 2026. Le champ reste : la base garde des projets des
      anciens studios, que store/ ne renvoie plus jamais (voir store/live.ts). */
  studio: "brand";
  type: string;
  title: string;
  palette: S.Brief["palette"];
  vibe: string;
  currency: "XOF";
  raw: string;
  /** Ville de la marque, si elle l'a écrite : reprise dans le devis. */
  place: string | null;
  link: string | null;
  modules: Record<string, any>;
  failed: string[];
  checked: Record<string, boolean>;
  checkTotal: number;
  progress: number;
  /** Notes libres du Creative Board : jamais générées par le modèle, seulement écrites
      et déplacées par l'utilisatrice. Position en pourcentage du board, pas en pixels,
      pour rester correcte quelle que soit la taille d'écran. */
  notes: { id: string; text: string; x: number; y: number; color: string }[];
  /** Choisi par l'utilisatrice au démarrage, jamais déduit par le modèle : passé tel quel
      dans le contexte de chaque module pour garder un style cohérent d'une création à l'autre. */
  styleDNA: string | null;
  /** Boutique : la vraie photo de chaque produit, envoyée par la créatrice (jamais
      générée, donc gratuite), rangée par nom de produit normalisé (domain/productPhotos.ts). */
  productPhotos?: Record<string, string>;
  /** Réglages de sa boutique publique (domain/shop.ts), jamais générés. */
  shop?: ShopSettings;
  /** Numéro WhatsApp des commandes passées depuis la boutique. */
  contactPhone?: string | null;
  /** Historique court (5 versions max) : un instantané des champs créatifs juste avant
      chaque régénération ou modification, pour pouvoir revenir en arrière. Pas une timeline
      figée en étapes inventées, seulement ce qui s'est réellement passé, dans l'ordre. */
  history: { id: string; label: string; snapshot: Pick<Project, "title" | "palette" | "modules">; createdAt: string }[];
  /** Débloqué à l'unité (paiement réglé, voir billing/settlement.ts) : jamais posé par le
      modèle ni par le client, seulement par settlePayment. Absent sur les anciens projets. */
  paidAt?: string | null;
  paidPaymentId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export const readBrief = (text: string, userId?: string) =>
  generate({ module: "brief", schema: S.BriefSchema, system: BRIEF_SYSTEM, user: briefUser(text), maxTokens: 700, userId });

const ctx = (p: Project) =>
  briefContext({ title: p.title, type: p.type, palette: p.palette, vibe: p.vibe, place: p.place, raw: p.raw, styleDNA: p.styleDNA });

/** Garde au plus 5 versions, la plus récente en tête. Appelé juste avant toute mutation
    réelle (régénération, opération de l'assistant), jamais à la création initiale : rien
    à restaurer avant le premier changement. */
function snapshot(p: Project, label: string) {
  const entry = {
    id: Math.random().toString(36).slice(2, 10), label,
    // Sans les photos : chacune pèse des dizaines de ko en URI data, et cinq copies par projet
    // alourdissaient chaque chargement et la base. Restaurer garde les photos du moment.
    snapshot: { title: p.title, palette: p.palette, modules: JSON.parse(JSON.stringify({ ...p.modules, images: undefined })) },
    createdAt: new Date().toISOString(),
  };
  p.history = [entry, ...p.history].slice(0, 5);
}

/** Un module = un appel. Ils partent ensemble et arrivent séparément. */
type ModuleSpec = { name: string; schema: any; system: string; maxTokens?: number };

const SPECS: ModuleSpec[] = [
  { name: "strategy", schema: S.BrandStrategySchema, system: BRAND_PROMPTS.strategy },
  { name: "names", schema: S.BrandNamesSchema, system: BRAND_PROMPTS.names },
  { name: "visual", schema: S.BrandVisualSchema, system: BRAND_PROMPTS.visual },
  { name: "products", schema: S.BrandProductsSchema, system: BRAND_PROMPTS.products },
  { name: "packaging", schema: S.BrandPackagingSchema, system: BRAND_PROMPTS.packaging },
  { name: "social", schema: S.BrandSocialSchema, system: BRAND_PROMPTS.social, maxTokens: 2500 },
  { name: "launch", schema: S.BrandLaunchSchema, system: BRAND_PROMPTS.launch },
];

/** Lance les modules demandés en parallèle ; chacun est rangé (ou noté en échec) dès qu'il arrive. */
async function runSpecs(p: Project, specs: ModuleSpec[], onEach?: (name: string) => unknown) {
  await Promise.all(specs.map(async (s) => {
    try {
      p.modules[s.name] = await generate({ module: s.name, schema: s.schema, system: s.system, user: ctx(p), maxTokens: s.maxTokens, userId: p.userId });
      p.failed = p.failed.filter((f) => f !== s.name);
    } catch {
      if (!p.failed.includes(s.name)) p.failed.push(s.name);
    }
    derive(p);
    p.updatedAt = new Date().toISOString();
    await onEach?.(s.name);
  }));
}

async function runModules(p: Project, names?: string[]) {
  // « Autres noms » refait aussi les slogans (même module) : le sien reste, en premier.
  const slogan: string | undefined = names?.includes("names") ? p.modules.names?.taglines?.[0] : undefined;
  // « Autres légendes » refait aussi la bio : celle qu'elle a écrite elle-même reste.
  const bio: string | undefined = names?.includes("social") && p.modules.social?.bioOwn ? p.modules.social.bio : undefined;
  await runSpecs(p, SPECS.filter((s) => !names || names.includes(s.name)));
  if (slogan && p.modules.names?.taglines)
    p.modules.names.taglines = [slogan, ...p.modules.names.taglines.filter((t: string) => t !== slogan)].slice(0, 3);
  if (bio !== undefined && p.modules.social) Object.assign(p.modules.social, { bio, bioOwn: true });
  if (names) forgetImages(p, names.flatMap((n) => IMAGE_KEYS_BY_MODULE[n] ?? []));
  await attachImages(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

/** Retire des photos existantes pour qu'attachImages() les refasse : après la régénération
    d'un module texte dont elles dépendent, ou un changement de palette (toutes). */
function forgetImages(p: Project, keys: string[]) {
  if (!p.modules.images) return;
  for (const k of keys) delete p.modules.images[k];
}

/** Lien public de la boutique. Il suit le nom de la marque (sinon une boutique renommée gardait
    « ma-marque-... » dans son adresse) ; un lien déjà envoyé reste bon, parce que la lecture se
    rabat sur le suffixe (linkTail, store/live.ts). Vrai s'il vient de changer. 10 caractères
    hexadécimaux de suffixe (10^12 combinaisons) : le titre se devine, le suffixe non. Un lien
    d'un ancien format, sans ce suffixe, n'est jamais touché. */
export function ensureLink(p: Project): boolean {
  const tail = `-${p.id.slice(0, 10)}`, link = `i/${slugify(p.title)}${tail}`;
  if (p.link === link || (p.link && !p.link.endsWith(tail))) return false;
  p.link = link;
  return true;
}

/** Tout ce qui est chiffré ou compté est recalculé ici, jamais renvoyé par le modèle. */
export function derive(p: Project) {
  const m = p.modules;
  if (m.names?.names?.length && p.title === "Ma marque") p.title = m.names.names[0].name;
  ensureLink(p);
  p.checkTotal = (m.launch?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0);
  if (m.products?.products) m.productsTotal = m.products.products.reduce((s: number, x: any) => s + x.price, 0);
  p.progress = progress(p.checked, p.checkTotal);
  return p;
}

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Les seuls champs du formulaire qu'un client peut poser à la création, chacun vérifié. Tout le
    reste (id, userId, paidAt, link, modules, studio...) est ignoré : recopier l'objet du
    client tel quel lui permettait de créer un projet déjà payé, chez quelqu'un d'autre, ou
    avec des modules qui n'ont jamais passé un schéma Zod. */
export function pickOverrides(raw: unknown): Partial<Pick<Project, "type" | "title" | "palette" | "vibe" | "styleDNA" | "place" | "contactPhone">> {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {
    type: str(o.type, 40), title: str(o.title, 60),
    palette: S.PaletteKey.safeParse(o.palette).success ? o.palette : null,
    vibe: str(o.vibe, 60), styleDNA: str(o.styleDNA, 200),
    place: str(o.place, 120), contactPhone: str(o.contactPhone, 40),
  };
  for (const k of Object.keys(out)) if (out[k] == null) delete out[k];
  return out;
}

/** Le projet tel qu'il existe avant tout module : le brief lu par le modèle, puis les choix
    explicites du formulaire (overrides) qui l'emportent sur lui. */
function newProject(userId: string, text: string, brief: S.Brief, overrides: unknown): Project {
  const now = new Date().toISOString();
  const o = pickOverrides(overrides);
  return {
    id: randomBytes(8).toString("hex"),
    userId,
    studio: "brand",
    type: o.type ?? brief.type,
    title: o.title ?? brief.title,
    palette: o.palette ?? brief.palette,
    vibe: o.vibe ?? brief.vibe,
    currency: "XOF",
    raw: text,
    place: o.place ?? brief.place,
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, notes: [],
    styleDNA: o.styleDNA ?? null,
    ...(o.contactPhone ? { contactPhone: o.contactPhone } : {}),
    history: [],
    createdAt: now, updatedAt: now,
  };
}

export async function createProject(userId: string, text: string, overrides: unknown = {}) {
  const brief = await readBrief(text, userId);
  const p = newProject(userId, text, brief, overrides);
  tagUsage(p.id, p.studio);
  return runModules(p);
}

export type StreamEvent =
  | { type: "project"; project: Project }
  | { type: "module"; name: string; project: Project }
  | { type: "done"; project: Project };

/**
 * Variante en flux de createProject : chaque module est signalé dès qu'il arrive,
 * au lieu d'attendre qu'ils soient tous réunis. L'appelant (la route HTTP)
 * décide quoi faire de chaque événement (l'écrire sur la réponse, sauvegarder le projet).
 */
export async function createProjectStreaming(
  userId: string,
  text: string,
  overrides: unknown,
  onEvent: (evt: StreamEvent) => unknown,
) {
  const brief = await readBrief(text, userId);
  const p = newProject(userId, text, brief, overrides);
  tagUsage(p.id, p.studio);
  await onEvent({ type: "project", project: p });
  await runSpecs(p, SPECS, (name) => onEvent({ type: "module", name, project: p }));

  // Toutes les photos partent ensemble une fois les textes connus (elles en dépendent),
  // et arrivent comme un seul module "images" : voir frontend/src/lib/palettes.ts, GEN_MODULES.
  await attachImages(p);
  p.updatedAt = new Date().toISOString();
  await onEvent({ type: "module", name: "images", project: p });

  await onEvent({ type: "done", project: p });
  return p;
}

export const regenerate = async (p: Project, moduleName: string) => {
  if (moduleName.startsWith("image:")) {
    // Une seule photo, sans nouvel appel texte : le bouton « Régénérer » d'une case vide ou
    // d'une photo qui ne plaît pas. Pas de snapshot : l'historique suit les textes, pas les photos.
    const key = moduleName.slice("image:".length);
    if (![...imagePlan(p), ...onDemandPlan(p)].some((img) => img.key === key)) throw new Error(`Aucune photo « ${key} » prévue pour ce projet`);
    await attachImages(p, [key]);
    p.updatedAt = new Date().toISOString();
    return p;
  }
  snapshot(p, `Avant régénération : ${moduleName}`);
  return runModules(p, [moduleName]);
};

/** Reprend l'état d'une version conservée dans l'historique. Ne restaure pas la version
    elle-même comme nouvelle entrée d'historique : restaurer n'est pas une régénération. */
export function restoreVersion(p: Project, versionId: string): Project {
  const v = p.history.find((h) => h.id === versionId);
  if (!v) throw new Error("Version introuvable");
  p.title = v.snapshot.title;
  p.palette = v.snapshot.palette;
  const images = p.modules.images;
  p.modules = JSON.parse(JSON.stringify(v.snapshot.modules));
  // Anciennes versions : elles portaient encore leurs photos, on garde celles du moment.
  if (images) p.modules.images = images;
  derive(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

/* ---------- Assistant : le modèle propose, le serveur applique ---------- */
export async function ask(p: Project, message: string) {
  const summary = {
    title: p.title, type: p.type, palette: p.palette, logo: p.modules.visual?.logo,
    produits: (p.modules.products?.products ?? []).map((x: any) => ({ nom: x.name, prix: x.price })),
    modules: SPECS.map((s) => s.name).filter((n) => p.modules[n]),
  };
  const out = await generate({
    module: "assistant", schema: S.AssistantSchema, system: ASSISTANT_SYSTEM,
    user: assistantUser(summary, message), maxTokens: 800, userId: p.userId,
  });
  await applyOps(p, out.ops);
  return { ...out, project: p };
}

const OP_LABELS: Record<S.PatchOp["op"], string> = {
  setPalette: "palette changée", setTitle: "titre modifié", setLogo: "logo changé",
  scalePrices: "prix ajustés", regenerate: "régénération demandée",
};
const labelForOps = (ops: S.PatchOp[]): string =>
  ops.length === 1 ? `Avant : ${OP_LABELS[ops[0]!.op]}` : `Avant : ${ops.length} changements`;

export async function applyOps(p: Project, ops: S.PatchOp[]) {
  if (ops.length) snapshot(p, labelForOps(ops));
  // Une seule régénération par lot (bouton ou réponse de l'assistant) : sans ça, six opérations
  // « regenerate » d'une même demande coûtaient six appels pour un seul passage de limite.
  let regenerated = false;
  for (const op of ops) {
    switch (op.op) {
      case "setPalette":
        p.palette = op.value; if (p.modules.visual) p.modules.visual.palette = op.value;
        // Chaque photo est générée dans les couleurs de la palette : toutes sont à refaire.
        forgetImages(p, Object.keys(p.modules.images ?? {}));
        break;
      case "setTitle":
        p.title = op.value;
        // Le nom est écrit dans le logo : il est devenu faux.
        forgetImages(p, ["brand", "packaging", "logo"]);
        break;
      case "setLogo": if (p.modules.visual) p.modules.visual.logo = op.value; break;
      case "scalePrices":
        if (p.modules.products?.products)
          p.modules.products.products = p.modules.products.products.map((x: any) => ({ ...x, price: Math.round((x.price * op.factor) / 500) * 500 }));
        break;
      case "regenerate":
        if (regenerated) break;
        regenerated = true;
        await runModules(p, [op.module]); break;
    }
  }
  derive(p);
  await attachImages(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

export { AiError };
