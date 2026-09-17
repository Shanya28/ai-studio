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
import { filterBeautyCatalog, resolveBeautyShopping } from "../domain/beautyCatalog.js";
import { filterBeautyAdvice, resolveAdviceIds } from "../domain/beautyAdvice.js";
import { routineStepBounds, hairCareStepBounds, type HairType, type SkinTimeBudget, type HairTimeBudget } from "../domain/beautyTime.js";
import type { SkinType } from "../domain/beautyCatalogData.js";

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
  /** Réponses explicites de l'onboarding Beauty (studio "beauty" uniquement, ignorées
      ailleurs). null = non renseigné : voir beautyDelegated pour distinguer "je ne sais pas"
      (le modèle déduit du texte libre) de "tu décides pour moi" (le modèle choisit
      librement une direction cohérente) — dans les deux cas le champ structuré reste null. */
  peauChoisie: SkinType | null;
  cheveuxType: HairType | null;
  objectifsChoisis: string[] | null;
  tempsMatin: SkinTimeBudget | null;
  tempsSoir: SkinTimeBudget | null;
  tempsCheveux: HairTimeBudget | null;
  /** Noms des champs ci-dessus pour lesquels l'utilisatrice a choisi "tu décides pour moi". */
  beautyDelegated: string[];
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

/** Étend ctx() avec les réponses explicites du wizard Beauty qui ne rentrent pas dans
    briefContext() (partagé par les 3 studios) : le modèle ne doit jamais avoir à redeviner
    ce que l'utilisatrice a déjà choisi. Utilisé par tous les appels generate() du pipeline
    Beauty, jamais par Event/Brand. */
const beautyCtx = (p: Project) => {
  const lines: string[] = [];
  if (p.cheveuxType) lines.push(`Type de cheveux choisi par l'utilisatrice : ${p.cheveuxType}.`);
  if (p.tempsCheveux) lines.push(`Temps cheveux disponible par semaine : ${p.tempsCheveux}.`);
  return lines.length ? `${ctx(p)}\n${lines.join("\n")}` : ctx(p);
};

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

/** Candidats catalogue/conseils filtrés à partir du profil déjà généré : jamais envoyés en
    entier au modèle, toujours calculés côté serveur avant de construire les schémas/prompts
    dynamiques des autres modules Beauty. */
function beautyCandidates(p: Project) {
  const profile = p.modules.profile;
  if (!profile) {
    return {
      products: [] as ReturnType<typeof filterBeautyCatalog>,
      advice: [] as ReturnType<typeof filterBeautyAdvice>,
      hairAdvice: [] as ReturnType<typeof filterBeautyAdvice>,
    };
  }
  return {
    products: filterBeautyCatalog({ peau: profile.peau, budget: p.budget }, { max: 18 }),
    advice: filterBeautyAdvice({ peau: profile.peau, objectifs: profile.objectifs }, { max: 16 }),
    hairAdvice: filterBeautyAdvice({ peau: profile.peau, objectifs: profile.objectifs }, { max: 10, topics: ["cheveux"] }),
  };
}

/**
 * Pipeline Beauty dédié, séparé de runModules() (Event/Brand, schémas statiques). Le profil
 * doit être connu AVANT tout filtrage catalogue, donc il est généré seul en premier ; les
 * autres modules repartent ensuite en parallèle avec des schémas construits sur les
 * candidats réels filtrés (voir domain/beautyCatalog.ts, domain/beautyAdvice.ts). Coût :
 * un aller-retour modèle de plus qu'avant (le profil), nécessaire pour ne jamais laisser le
 * modèle inventer un nom de marque, un prix ou une source.
 */
async function runBeautyModules(p: Project, names?: string[], onEach?: (name: string) => Promise<void>) {
  const wantsProfile = !names || names.includes("profile");
  if (wantsProfile) {
    try {
      const schema = S.buildProfileSchema({ peau: p.peauChoisie, cheveux: p.cheveuxType });
      const system = BEAUTY_PROMPTS.profile({ peau: p.peauChoisie, cheveux: p.cheveuxType, delegated: p.beautyDelegated });
      p.modules.profile = await generate({ module: "profile", schema, system, user: beautyCtx(p), userId: p.userId });
      // Une liste d'objectifs cochée explicitement a la même certitude qu'un choix de peau :
      // le modèle ne peut rien y ajouter, elle remplace la sienne plutôt que d'être repassée
      // en entrée d'un second appel.
      if (p.objectifsChoisis?.length) p.modules.profile.objectifs = p.objectifsChoisis;
      p.failed = p.failed.filter((f) => f !== "profile");
    } catch {
      if (!p.failed.includes("profile")) p.failed.push("profile");
    }
    derive(p);
    p.updatedAt = new Date().toISOString();
    await onEach?.("profile");
  }

  const rest = (names ?? ["routine", "hairCare", "looks", "shopping", "getready"]).filter((n) => n !== "profile");
  if (rest.length && p.modules.profile) {
    const { products, advice, hairAdvice } = beautyCandidates(p);
    const productIds = products.map((x) => x.id);
    const adviceIds = advice.map((x) => x.id);
    const hairAdviceIds = hairAdvice.map((x) => x.id);
    const routineBounds = { matin: routineStepBounds(p.tempsMatin), soir: routineStepBounds(p.tempsSoir) };
    const hairBounds = hairCareStepBounds(p.tempsCheveux);
    const specs = ([
      { name: "routine", schema: S.buildRoutineSchema(adviceIds, routineBounds), system: BEAUTY_PROMPTS.routine(advice, routineBounds) },
      { name: "hairCare", schema: S.buildHairCareSchema(hairAdviceIds, hairBounds), system: BEAUTY_PROMPTS.hairCare(hairAdvice, hairBounds) },
      { name: "looks", schema: S.LooksSchema, system: BEAUTY_PROMPTS.looks, maxTokens: 2500 },
      { name: "shopping", schema: S.buildBeautyShoppingSchema(productIds), system: BEAUTY_PROMPTS.shopping(products) },
      { name: "getready", schema: S.buildGetReadySchema(adviceIds), system: BEAUTY_PROMPTS.getready(advice) },
    ] as ModuleSpec[]).filter((s) => rest.includes(s.name));

    await Promise.all(specs.map(async (s) => {
      try {
        const value = await generate({ module: s.name, schema: s.schema, system: s.system, user: beautyCtx(p), maxTokens: s.maxTokens, userId: p.userId });
        if (s.name === "shopping") {
          p.modules.shopping = resolveBeautyShopping(value.groups);
        } else if (s.name === "routine") {
          p.modules.routine = {
            matin: value.matin.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
            soir: value.soir.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
          };
        } else if (s.name === "hairCare") {
          p.modules.hairCare = {
            daily: value.daily.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
            weekly: value.weekly.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
            washDay: value.washDay.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
          };
        } else if (s.name === "getready") {
          p.modules.getready = { groups: value.groups.map((g: any) => ({ group: g.group, items: g.items, advices: resolveAdviceIds(g.adviceIds) })) };
        } else {
          p.modules.looks = value;
        }
        p.failed = p.failed.filter((f) => f !== s.name);
      } catch {
        if (!p.failed.includes(s.name)) p.failed.push(s.name);
      }
      derive(p);
      p.updatedAt = new Date().toISOString();
      await onEach?.(s.name);
    }));
  }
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
    if (m.shopping) m.shoppingTotal = m.shopping.total;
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
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, guestList: [], notes: [], styleDNA: (overrides as any).styleDNA ?? null,
    peauChoisie: (overrides as any).peauChoisie ?? null, cheveuxType: (overrides as any).cheveuxType ?? null,
    objectifsChoisis: (overrides as any).objectifsChoisis ?? null, tempsMatin: (overrides as any).tempsMatin ?? null,
    tempsSoir: (overrides as any).tempsSoir ?? null, tempsCheveux: (overrides as any).tempsCheveux ?? null,
    beautyDelegated: (overrides as any).beautyDelegated ?? [], history: [],
    createdAt: now, updatedAt: now, ...overrides,
  };
  return p.studio === "beauty" ? runBeautyModules(p) : runModules(p);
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
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, guestList: [], notes: [], styleDNA: (overrides as any).styleDNA ?? null,
    peauChoisie: (overrides as any).peauChoisie ?? null, cheveuxType: (overrides as any).cheveuxType ?? null,
    objectifsChoisis: (overrides as any).objectifsChoisis ?? null, tempsMatin: (overrides as any).tempsMatin ?? null,
    tempsSoir: (overrides as any).tempsSoir ?? null, tempsCheveux: (overrides as any).tempsCheveux ?? null,
    beautyDelegated: (overrides as any).beautyDelegated ?? [], history: [],
    createdAt: now, updatedAt: now, ...overrides,
  };
  await onEvent({ type: "project", project: p });

  if (p.studio === "beauty") {
    await runBeautyModules(p, undefined, async (name) => { await onEvent({ type: "module", name, project: p }); });
  } else {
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
  }

  await attachImages(p);
  const imageName = p.studio === "event" ? "moodboardImage" : p.studio === "brand" ? "packagingImage" : null;
  if (imageName) await onEvent({ type: "module", name: imageName, project: p });

  await onEvent({ type: "done", project: p });
  return p;
}

export const regenerate = (p: Project, moduleName: string) => {
  snapshot(p, `Avant régénération : ${moduleName}`);
  return p.studio === "beauty" ? runBeautyModules(p, [moduleName]) : runModules(p, [moduleName]);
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
      case "regenerate": await (p.studio === "beauty" ? runBeautyModules(p, [op.module]) : runModules(p, [op.module])); break;
    }
  }
  derive(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

export { AiError };
