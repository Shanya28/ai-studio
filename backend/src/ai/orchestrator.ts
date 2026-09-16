import { generate, AiError } from "./client.js";
import * as S from "./schemas.js";
import { BRIEF_SYSTEM, briefUser } from "./prompts/brief.js";
import { EVENT_PROMPTS } from "./prompts/event.js";
import { BRAND_PROMPTS } from "./prompts/brand.js";
import { BEAUTY_PROMPTS } from "./prompts/beauty.js";
import { ASSISTANT_SYSTEM, assistantUser } from "./prompts/assistant.js";
import { briefContext } from "./prompts/common.js";
import { buildBudget, budgetTotals, perHead, tierOf, type BudgetLine } from "../domain/money.js";
import { buildShopping, buildSchedule } from "../domain/quantities.js";
import { progress, slugify } from "../domain/progress.js";
import { generateImage, moodboardPrompt, packagingPrompt } from "./images.js";

export type Project = {
  id: string;
  userId: string;
  studio: "event" | "brand" | "beauty";
  type: string;
  title: string;
  palette: S.Brief["palette"];
  vibe: string;
  currency: "XOF" | "EUR" | "USD";
  raw: string;
  guests: number | null;
  budget: number | null;
  date: string | null;
  time: string | null;
  place: string | null;
  link: string | null;
  modules: Record<string, any>;
  failed: string[];
  checked: Record<string, boolean>;
  checkTotal: number;
  progress: number;
  guestList: { name: string; status: "Vient" | "Peut-être" | "Ne vient pas"; via: "lien" | "manuel" }[];
  /** Notes libres du Creative Board : jamais générées par le modèle, seulement écrites
      et déplacées par l'utilisatrice. Position en pourcentage du board, pas en pixels,
      pour rester correcte quelle que soit la taille d'écran. */
  notes: { id: string; text: string; x: number; y: number; color: string }[];
  /** Choisi par l'utilisatrice au démarrage, jamais déduit par le modèle : passé tel quel
      dans le contexte de chaque module pour garder un style cohérent d'une création à l'autre. */
  styleDNA: string | null;
  /** Historique court (5 versions max) : un instantané des champs créatifs juste avant
      chaque régénération ou modification, pour pouvoir revenir en arrière. Pas une timeline
      figée en étapes inventées, seulement ce qui s'est réellement passé, dans l'ordre. */
  history: { id: string; label: string; snapshot: Pick<Project, "title" | "budget" | "palette" | "modules">; createdAt: string }[];
  createdAt: string;
  updatedAt: string;
};

export const readBrief = (text: string, userId?: string) =>
  generate({ module: "brief", schema: S.BriefSchema, system: BRIEF_SYSTEM, user: briefUser(text), maxTokens: 700, userId });

const ctx = (p: Project) =>
  briefContext({ title: p.title, type: p.type, guests: p.guests, budget: p.budget, palette: p.palette, vibe: p.vibe, date: p.date, time: p.time, place: p.place, raw: p.raw, styleDNA: p.styleDNA });

/** Garde au plus 5 versions, la plus récente en tête. Appelé juste avant toute mutation
    réelle (régénération, opération de l'assistant), jamais à la création initiale : rien
    à restaurer avant le premier changement. */
function snapshot(p: Project, label: string) {
  const entry = {
    id: Math.random().toString(36).slice(2, 10), label,
    snapshot: { title: p.title, budget: p.budget, palette: p.palette, modules: JSON.parse(JSON.stringify(p.modules)) },
    createdAt: new Date().toISOString(),
  };
  p.history = [entry, ...p.history].slice(0, 5);
}

/** Un module = un appel. Ils partent ensemble et arrivent séparément. */
type ModuleSpec = { name: string; schema: any; system: string; maxTokens?: number };

function specsFor(p: Project): ModuleSpec[] {
  if (p.studio === "brand") return [
    { name: "strategy", schema: S.BrandStrategySchema, system: BRAND_PROMPTS.strategy },
    { name: "names", schema: S.BrandNamesSchema, system: BRAND_PROMPTS.names },
    { name: "visual", schema: S.BrandVisualSchema, system: BRAND_PROMPTS.visual },
    { name: "products", schema: S.BrandProductsSchema, system: BRAND_PROMPTS.products },
    { name: "packaging", schema: S.BrandPackagingSchema, system: BRAND_PROMPTS.packaging },
    { name: "social", schema: S.BrandSocialSchema, system: BRAND_PROMPTS.social, maxTokens: 2500 },
    { name: "launch", schema: S.BrandLaunchSchema, system: BRAND_PROMPTS.launch },
  ];
  if (p.studio === "beauty") return [
    { name: "profile", schema: S.BeautyProfileSchema, system: BEAUTY_PROMPTS.profile },
    { name: "routine", schema: S.RoutineSchema, system: BEAUTY_PROMPTS.routine },
    { name: "looks", schema: S.LooksSchema, system: BEAUTY_PROMPTS.looks, maxTokens: 2500 },
    { name: "shopping", schema: S.BeautyShoppingSchema, system: BEAUTY_PROMPTS.shopping },
    { name: "getready", schema: S.GetReadySchema, system: BEAUTY_PROMPTS.getready },
  ];
  return [
    { name: "theme", schema: S.ThemeSchema, system: EVENT_PROMPTS.theme },
    { name: "mood", schema: S.MoodSchema, system: EVENT_PROMPTS.mood },
    { name: "budgetSplit", schema: S.BudgetSplitSchema, system: EVENT_PROMPTS.budgetSplit },
    { name: "shopping", schema: S.ShoppingSchema, system: EVENT_PROMPTS.shopping, maxTokens: 2500 },
    { name: "food", schema: S.FoodSchema, system: EVENT_PROMPTS.food },
    { name: "playlist", schema: S.PlaylistSchema, system: EVENT_PROMPTS.playlist },
    { name: "activities", schema: S.ActivitiesSchema, system: EVENT_PROMPTS.activities },
    { name: "schedule", schema: S.ScheduleSchema, system: EVENT_PROMPTS.schedule },
    { name: "messages", schema: S.MessagesSchema, system: EVENT_PROMPTS.messages },
    { name: "checklist", schema: S.ChecklistSchema, system: EVENT_PROMPTS.checklist },
    { name: "invitation", schema: S.InvitationSchema, system: EVENT_PROMPTS.invitation },
  ];
}

async function runModules(p: Project, names?: string[]) {
  const specs = specsFor(p).filter((s) => !names || names.includes(s.name));
  const results = await Promise.allSettled(
    specs.map((s) => generate({ module: s.name, schema: s.schema, system: s.system, user: ctx(p), maxTokens: s.maxTokens, userId: p.userId }))
  );
  results.forEach((r, i) => {
    const name = specs[i]!.name;
    if (r.status === "fulfilled") {
      p.modules[name] = r.value;
      p.failed = p.failed.filter((f) => f !== name);
    } else if (!p.failed.includes(name)) {
      p.failed.push(name);
    }
  });
  derive(p);
  await attachImages(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

/** Tout ce qui est chiffré, daté ou compté est recalculé ici, jamais renvoyé par le modèle. */
export function derive(p: Project) {
  const m = p.modules;
  if (p.studio === "event") {
    if (m.budgetSplit && p.budget != null) {
      const previous: BudgetLine[] = m.budget?.lines ?? [];
      const lines = buildBudget(p.budget, m.budgetSplit.lines);
      lines.forEach((l) => { l.real = previous.find((x) => x.cat === l.cat)?.real ?? 0; });
      m.budget = { total: p.budget, lines, ...budgetTotals(lines, p.budget), perHead: perHead(p.budget, p.guests ?? 1), tier: tierOf(perHead(p.budget, p.guests ?? 1)) };
    }
    if (m.shopping?.groups) m.shoppingList = buildShopping(m.shopping.groups, p.guests ?? 1);
    if (m.schedule?.steps) m.timeline = buildSchedule(p.time ?? "18:00", m.schedule.steps);
    if (!p.link) p.link = `i/${slugify(p.title)}-${p.id.slice(0, 5)}`;
    p.checkTotal =
      (m.checklist?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0) +
      (m.shoppingList ?? []).reduce((n: number, g: any) => n + g.items.length, 0);
  }
  if (p.studio === "brand") {
    if (m.names?.names?.length && p.title === "Ma marque") p.title = m.names.names[0].name;
    p.checkTotal = (m.launch?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0);
    if (m.products?.products) m.productsTotal = m.products.products.reduce((s: number, x: any) => s + x.price, 0);
  }
  if (p.studio === "beauty") {
    p.checkTotal =
      (m.getready?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0) +
      (m.shopping?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0);
    if (m.shopping?.groups) m.shoppingTotal = m.shopping.groups.reduce((s: number, g: any) => s + g.items.reduce((t: number, i: any) => t + i.price, 0), 0);
  }
  p.progress = progress(p.checked, p.checkTotal, p.guestList.length > 0);
  return p;
}

/**
 * Un seul essai par projet, jamais répété sur une simple régénération de module : tant qu'aucun
 * fournisseur d'images n'est branché (voir ai/images.ts), ceci pose juste moodboardImage/
 * packagingImage à null une fois pour toutes, et l'interface retombe sur la scène SVG.
 */
async function attachImages(p: Project) {
  if (p.studio === "event" && p.modules.theme && p.modules.moodboardImage === undefined) {
    p.modules.moodboardImage = await generateImage(moodboardPrompt(p.modules.theme, p.palette));
  }
  if (p.studio === "brand" && p.modules.packaging && p.modules.packagingImage === undefined) {
    p.modules.packagingImage = await generateImage(packagingPrompt(p.modules.packaging, p.palette));
  }
}

export async function createProject(userId: string, text: string, overrides: Partial<Project> = {}) {
  const brief = await readBrief(text, userId);
  const now = new Date().toISOString();
  const p: Project = {
    id: Math.random().toString(36).slice(2, 12),
    userId, studio: brief.studio, type: brief.type, title: brief.title,
    palette: brief.palette, vibe: brief.vibe, currency: brief.currency, raw: text,
    guests: brief.guests, budget: brief.budget, date: brief.date, time: brief.time, place: brief.place,
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, guestList: [], notes: [], styleDNA: (overrides as any).styleDNA ?? null, history: [],
    createdAt: now, updatedAt: now, ...overrides,
  };
  return runModules(p);
}

export type StreamEvent =
  | { type: "project"; project: Project }
  | { type: "module"; name: string; project: Project }
  | { type: "done"; project: Project };

/**
 * Variante en flux de createProject : chaque module est signalé dès qu'il arrive,
 * au lieu d'attendre que Promise.allSettled ait tout réuni. L'appelant (la route HTTP)
 * décide quoi faire de chaque événement (l'écrire sur la réponse, sauvegarder le projet).
 */
export async function createProjectStreaming(
  userId: string,
  text: string,
  overrides: Partial<Project> = {},
  onEvent: (evt: StreamEvent) => unknown,
) {
  const brief = await readBrief(text, userId);
  const now = new Date().toISOString();
  const p: Project = {
    id: Math.random().toString(36).slice(2, 12),
    userId, studio: brief.studio, type: brief.type, title: brief.title,
    palette: brief.palette, vibe: brief.vibe, currency: brief.currency, raw: text,
    guests: brief.guests, budget: brief.budget, date: brief.date, time: brief.time, place: brief.place,
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, guestList: [], notes: [], styleDNA: (overrides as any).styleDNA ?? null, history: [],
    createdAt: now, updatedAt: now, ...overrides,
  };
  await onEvent({ type: "project", project: p });

  const specs = specsFor(p);
  await Promise.all(specs.map(async (s) => {
    try {
      const value = await generate({ module: s.name, schema: s.schema, system: s.system, user: ctx(p), maxTokens: s.maxTokens, userId: p.userId });
      p.modules[s.name] = value;
      p.failed = p.failed.filter((f) => f !== s.name);
    } catch {
      if (!p.failed.includes(s.name)) p.failed.push(s.name);
    }
    derive(p);
    p.updatedAt = new Date().toISOString();
    await onEvent({ type: "module", name: s.name, project: p });
  }));

  await attachImages(p);
  const imageName = p.studio === "event" ? "moodboardImage" : p.studio === "brand" ? "packagingImage" : null;
  if (imageName) await onEvent({ type: "module", name: imageName, project: p });

  await onEvent({ type: "done", project: p });
  return p;
}

export const regenerate = (p: Project, moduleName: string) => {
  snapshot(p, `Avant régénération : ${moduleName}`);
  return runModules(p, [moduleName]);
};

/** Reprend l'état d'une version conservée dans l'historique. Ne restaure pas la version
    elle-même comme nouvelle entrée d'historique : restaurer n'est pas une régénération. */
export function restoreVersion(p: Project, versionId: string): Project {
  const v = p.history.find((h) => h.id === versionId);
  if (!v) throw new Error("Version introuvable");
  p.title = v.snapshot.title;
  p.budget = v.snapshot.budget;
  p.palette = v.snapshot.palette;
  p.modules = JSON.parse(JSON.stringify(v.snapshot.modules));
  derive(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

/* ---------- Assistant : le modèle propose, le serveur applique ---------- */
export async function ask(p: Project, message: string) {
  const summary = {
    studio: p.studio, title: p.title, guests: p.guests, budget: p.budget, palette: p.palette,
    categories: (p.modules.budget?.lines ?? []).map((l: any) => l.cat),
    invitation: p.modules.invitation?.template, logo: p.modules.visual?.logo,
    modules: Object.keys(p.modules),
  };
  const out = await generate({
    module: "assistant", schema: S.AssistantSchema, system: ASSISTANT_SYSTEM,
    user: assistantUser(summary, message), maxTokens: 800, userId: p.userId,
  });
  await applyOps(p, out.ops);
  return { ...out, project: p };
}

const OP_LABELS: Record<string, string> = {
  setBudget: "budget modifié", setGuests: "nombre d'invitées modifié", setPalette: "palette changée",
  setInvitationTemplate: "gabarit d'invitation changé", setTitle: "titre modifié", setLogo: "logo changé",
  scaleCategory: "répartition ajustée", scalePrices: "prix ajustés", trimRoutine: "routine raccourcie",
  regenerate: "régénération demandée",
};
const labelForOps = (ops: S.PatchOp[]): string =>
  ops.length === 1 ? `Avant : ${OP_LABELS[ops[0]!.op] ?? "modification"}` : `Avant : ${ops.length} changements`;

export async function applyOps(p: Project, ops: S.PatchOp[]) {
  if (ops.length) snapshot(p, labelForOps(ops));
  for (const op of ops) {
    switch (op.op) {
      case "setBudget": p.budget = op.value; break;
      case "setGuests": p.guests = op.value; break;
      case "setPalette": p.palette = op.value; if (p.modules.visual) p.modules.visual.palette = op.value; break;
      case "setInvitationTemplate": p.modules.invitation = { ...(p.modules.invitation ?? {}), template: op.value }; break;
      case "setTitle": p.title = op.value; break;
      case "setLogo": if (p.modules.visual) p.modules.visual.logo = op.value; break;
      case "scaleCategory": {
        const line = p.modules.budgetSplit?.lines?.find((l: any) => l.cat.toLowerCase() === op.cat.toLowerCase());
        if (line) line.share = Math.max(0.01, line.share * op.factor);
        break;
      }
      case "scalePrices":
        if (p.modules.products?.products)
          p.modules.products.products = p.modules.products.products.map((x: any) => ({ ...x, price: Math.round((x.price * op.factor) / 500) * 500 }));
        break;
      case "trimRoutine":
        if (p.modules.routine) {
          p.modules.routine.matin = p.modules.routine.matin.slice(0, op.value);
          p.modules.routine.soir = p.modules.routine.soir.slice(0, op.value);
        }
        break;
      case "regenerate": await runModules(p, [op.module]); break;
    }
  }
  derive(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

export { AiError };
