import { randomBytes } from "crypto";
import { generate, AiError, tagUsage } from "./client.js";
import * as S from "./schemas.js";
import { BRIEF_SYSTEM, briefUser } from "./prompts/brief.js";
import { EVENT_PROMPTS, CEREMONY_PROMPTS } from "./prompts/event.js";
import { BRAND_PROMPTS } from "./prompts/brand.js";
import { BEAUTY_PROMPTS } from "./prompts/beauty.js";
import { TECH_PROMPTS, techContext } from "./prompts/tech.js";
import { MONEY_PROMPTS, moneyContext } from "./prompts/money.js";
import { ASSISTANT_SYSTEM, assistantUser } from "./prompts/assistant.js";
import { briefContext } from "./prompts/common.js";
import { buildBudget, budgetTotals, perHead, tierOf, type BudgetLine } from "../domain/money.js";
import { buildShopping, buildSchedule } from "../domain/quantities.js";
import { progress, slugify } from "../domain/progress.js";
import { attachImages, imagePlan, onDemandPlan, IMAGE_KEYS_BY_MODULE } from "./images.js";
import { filterBeautyCatalog, resolveBeautyShopping } from "../domain/beautyCatalog.js";
import { filterBeautyAdvice, resolveAdviceIds } from "../domain/beautyAdvice.js";
import { routineStepBounds, hairCareStepBounds, type HairType, type SkinTimeBudget, type HairTimeBudget } from "../domain/beautyTime.js";
import type { SkinType, BeautyCategory } from "../domain/beautyCatalogData.js";
import { parseNailShape, parseNailWish, nailShapeWords, type NailShape } from "../domain/beautyNails.js";
import { parsePhoto } from "../domain/imageInput.js";
import { buildEveryDay, buildThisWeek } from "../domain/beautyPlanning.js";
import { parseTechType, parseStudyTime, parseShortText, studyMinutes, numbersIn, buildRevisionPlan, buildPitchTiming, type StudyTime } from "../domain/techPrep.js";
import {
  parseCeremony, newCeremony, buildTemps, buildPagne, cotisationTotals, buildRoles, tempsBudgetCat,
  CEREMONY_LABEL, TEMPS_LABEL, TEMPS_START, type Ceremony,
} from "../domain/ceremony.js";

export type Project = {
  id: string;
  userId: string;
  studio: "event" | "brand" | "beauty" | "tech" | "money";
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
  guestList: { name: string; status: "Vient" | "Peut-être" | "Ne vient pas"; via: "lien" | "manuel"; email?: string | null;
    /** Combien de personnes cette réponse représente, elle comprise (page d'invitation). Absent : 1. */
    count?: number }[];
  /** Rappel par email programmé (Event uniquement) : envoyé une seule fois, à toutes les
      invitées de guestList qui ont un email renseigné, voir email/reminders.ts et le
      minuteur dans index.ts. reminderSentAt reste null tant que rien n'est parti. */
  reminderScheduledAt: string | null;
  reminderSentAt: string | null;
  /** Adresses déjà servies pour le rappel en cours, et passages du minuteur (email/reminders.ts).
      Remis à zéro quand le rappel est reprogrammé. */
  reminderDelivered?: string[];
  reminderAttempts?: number;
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
      librement une direction cohérente), dans les deux cas le champ structuré reste null. */
  peauChoisie: SkinType | null;
  cheveuxType: HairType | null;
  objectifsChoisis: string[] | null;
  tempsMatin: SkinTimeBudget | null;
  tempsSoir: SkinTimeBudget | null;
  tempsCheveux: HairTimeBudget | null;
  /** Noms des champs ci-dessus pour lesquels l'utilisatrice a choisi "tu décides pour moi". */
  beautyDelegated: string[];
  /** Catégories explicitement choisies à l'étape "Sur quoi veux-tu travailler ?" du wizard
      (sous-ensemble de "peau"/"cheveux"/"levres"/"dents"/"corps"/"ongles"/"bien-etre") :
      seuls les modules correspondants sont générés, jamais les dix systématiquement. Jamais
      vide (["peau"] par défaut) pour toujours avoir au moins un module de fond. */
  beautyFocus: string[];
  /** Étape "Ongles" du wizard (focus "ongles" seulement) : forme et longueur de SES ongles,
      et l'envie de nail art dans ses mots ("style soleil"). Le module looks et la photo
      nail0 partent de là : voir prompts/beauty.ts (looks) et images.ts (nailPrompt). null
      sur les anciens projets et hors focus. */
  onglesForme: NailShape | null;
  onglesEnvie: string | null;
  /** Photo de SA main, envoyée par l'utilisatrice et passée en image de référence au modèle
      d'image (input_image_0) pour que le nail art soit peint sur ses ongles à elle, pas sur
      des mains d'illustration. URI data validée par domain/imageInput.ts (JPEG ou PNG, moins
      de 480×480, 150 ko) : jamais une URL distante, rien n'est téléchargé pour le compte de
      l'utilisatrice. null = pas de photo, les photos d'ongles restent génériques. Jamais
      exposée sur la page publique (public.routes.ts liste ses champs un par un). */
  onglesPhoto: string | null;
  /** Tech Studio (studio "tech" uniquement, null ailleurs). p.type vaut "entretien" ou
      "etude-de-cas" (domain/techPrep.ts, parseTechType) et p.date porte la date de l'entretien.
      Poste et entreprise partent tels quels dans le prompt, normalisés par parseShortText ;
      techTemps est le temps de révision par jour, d'où le planning est calculé (jamais par
      le modèle) ; techCapture, une capture d'écran de son projet, mêmes bornes et même
      traitement que onglesPhoto, donnée au modèle d'image pour la photo « mockup ». */
  techPoste: string | null;
  techEntreprise: string | null;
  techTemps: StudyTime | null;
  techCapture: string | null;
  /** Vitrine d'une marque : la vraie photo de chaque produit, envoyée par la créatrice (jamais
      générée, donc gratuite), rangée par nom de produit normalisé (domain/productPhotos.ts). */
  productPhotos?: Record<string, string>;
  /** Cérémonie d'Event Studio (mariage, dot, baptême), null pour une fête ordinaire et hors
      Event. Porte ce qui vient d'elle et pas du modèle (temps choisis et leurs dates, pagne,
      cotisations, rôles attribués), hors de modules pour survivre aux régénérations. Décide
      des modules générés (specsFor) et du prix du projet (domain/billing.ts). Absent sur les
      anciens projets. */
  ceremony?: Ceremony | null;
  /** Format ou typologie du lieu pour Event / Cérémonie (ex: cour familiale, salle, plein air). */
  eventFormatLieu?: string | null;
  /** Contact téléphonique / WhatsApp commercial (Brand Studio / Cérémonie) pour les commandes directes depuis la vitrine. */
  contactPhone?: string | null;
  /** Historique court (5 versions max) : un instantané des champs créatifs juste avant
      chaque régénération ou modification, pour pouvoir revenir en arrière. Pas une timeline
      figée en étapes inventées, seulement ce qui s'est réellement passé, dans l'ordre. */
  history: { id: string; label: string; snapshot: Pick<Project, "title" | "budget" | "palette" | "modules">; createdAt: string }[];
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
  briefContext({ title: p.title, type: p.type, guests: p.guests, budget: p.budget, palette: p.palette, vibe: p.vibe, date: p.date, time: p.time, place: p.place, raw: p.raw, styleDNA: p.styleDNA });

/** Cérémonie : le contexte commun, plus le type et les temps qu'elle a choisis. La ligne des
    temps ne porte que leurs ids, sans autre texte : ai/mock.ts la relit telle quelle, et c'est
    la liste exacte que le schéma des temps impose (buildTempsSchema). */
const ceremonyCtx = (p: Project) => {
  const c = p.ceremony!;
  const when = c.temps.map((t) => `${TEMPS_LABEL[t.kind]} : ${t.date ?? p.date ?? "date à fixer"} à ${t.time ?? TEMPS_START[t.kind]}`).join(" ; ");
  let extra = "";
  if (p.eventFormatLieu) {
    extra += `\nFormat du lieu : ${p.eventFormatLieu}. Adapte l'ambiance, les modèles et conseils à ce type d'espace.`;
  }
  if (c.tresorierNom || c.tresorierMomo) {
    extra += `\nTrésorier(e) de la famille pour les cotisations : ${c.tresorierNom || "désigné(e)"}${c.tresorierMomo ? ` (numéro MoMo : ${c.tresorierMomo})` : ""}. Tu peux mentionner ces coordonnées dans l'appel aux cotisations.`;
  }
  return `${ctx(p)}
Cérémonie : ${CEREMONY_LABEL[c.kind]}.
Temps de la cérémonie : ${c.temps.map((t) => t.kind).join(", ")}
Dates prévues : ${when}.${extra}`;
};

/** Tech et Money ont leur propre contexte : invitées et heure n'y ont pas de sens. */
const userCtx = (p: Project) =>
  p.studio === "money"
    ? moneyContext({ raw: p.raw, type: p.type, title: p.title, budget: p.budget, currency: p.currency })
    : p.studio === "tech"
    ? techContext({ raw: p.raw, type: p.type, title: p.title, techPoste: p.techPoste, techEntreprise: p.techEntreprise, date: p.date, styleDNA: p.styleDNA })
    : p.ceremony ? ceremonyCtx(p) : ctx(p);

/** Les seuls chiffres qu'un texte Tech a le droit d'écrire sur elle : ceux qu'elle a écrits. */
const techAllowedNumbers = (p: Project) => numbersIn([p.raw, p.title, p.techPoste ?? "", p.techEntreprise ?? ""].join(" "));

/** Miroir de frontend/src/lib/palettes.ts BEAUTY_FOCUS_OPTIONS, pour formuler p.beautyFocus
    en français dans le contexte modèle (voir beautyCtx() ci-dessous). */
const FOCUS_LABEL: Record<string, string> = {
  peau: "peau", cheveux: "cheveux", levres: "lèvres", dents: "dents",
  corps: "corps", ongles: "ongles et maquillage", "bien-etre": "bien-être",
};

/** Étend ctx() avec les réponses explicites du wizard Beauty qui ne rentrent pas dans
    briefContext() (partagé par Event, Brand et Beauty ; Tech a techContext()) : le modèle ne doit jamais avoir à redeviner
    ce que l'utilisatrice a déjà choisi. Utilisé par tous les appels generate() du pipeline
    Beauty, jamais par Event/Brand. */
const beautyCtx = (p: Project) => {
  const lines: string[] = [];
  // Sans cette ligne, le modèle n'a aucune idée des catégories cochées au Focus (ni
  // buildProfileSchema ni briefContext() ne la transportent) et retombe par habitude sur des
  // objectifs de peau même pour un focus "dents" ou "corps" uniquement.
  const focusLabels = p.beautyFocus.map((f) => FOCUS_LABEL[f] ?? f).join(", ");
  // Sur sa propre ligne, sans autre texte : ai/mock.ts (mockGenerate, override "profile")
  // relit cette ligne telle quelle pour savoir si "peau" fait partie du focus. Une consigne
  // en français ajoutée sur la même ligne finirait par mentionner "peau" elle-même
  // (ex. "jamais sur la peau par défaut") et fausserait cette lecture.
  lines.push(`Catégories choisies par l'utilisatrice pour ce projet (étape "Focus" du wizard) : ${focusLabels}.`);
  lines.push(`Tout ce que tu génères (objectifs, conseils, routines, plan de préparation, achats) doit rester strictement dans ces catégories, jamais mélangé avec une autre : par exemple un focus "dents" seul ne doit jamais faire apparaître de manucure, d'épilation ou de conseils de peau, même à titre d'exemple ou par habitude.`);
  if (p.cheveuxType) lines.push(`Type de cheveux choisi par l'utilisatrice : ${p.cheveuxType}.`);
  if (p.tempsCheveux) lines.push(`Temps cheveux disponible par semaine : ${p.tempsCheveux}.`);
  if (p.onglesForme) lines.push(`Ongles de l'utilisatrice : ${nailShapeWords(p.onglesForme)}.`);
  // Sur sa propre ligne, guillemets français : ai/mock.ts (override "looks") relit cette
  // ligne telle quelle pour construire le premier concept d'ongles à partir de l'envie.
  if (p.onglesEnvie) lines.push(`Nail art voulu par l'utilisatrice, dans ses mots : « ${p.onglesEnvie} ».`);
  return `${ctx(p)}\n${lines.join("\n")}`;
};

/** Garde au plus 5 versions, la plus récente en tête. Appelé juste avant toute mutation
    réelle (régénération, opération de l'assistant), jamais à la création initiale : rien
    à restaurer avant le premier changement. */
function snapshot(p: Project, label: string) {
  const entry = {
    id: Math.random().toString(36).slice(2, 10), label,
    // Sans les photos : chacune pèse des dizaines de ko en URI data, et cinq copies par projet
    // alourdissaient chaque chargement et la base. Restaurer garde les photos du moment.
    snapshot: { title: p.title, budget: p.budget, palette: p.palette, modules: JSON.parse(JSON.stringify({ ...p.modules, images: undefined })) },
    createdAt: new Date().toISOString(),
  };
  p.history = [entry, ...p.history].slice(0, 5);
}

/** Un module = un appel. Ils partent ensemble et arrivent séparément. */
type ModuleSpec = { name: string; schema: any; system: string; maxTokens?: number };

function specsFor(p: Project): ModuleSpec[] {
  if (p.studio === "money") {
    if (p.type === "business") return [
      { name: "businessPlan", schema: S.MoneyBusinessSchema, system: MONEY_PROMPTS.businessPlan, maxTokens: 2500 },
    ];
    if (p.type === "savings") return [
      { name: "savingsPlan", schema: S.MoneySavingsSchema, system: MONEY_PROMPTS.savingsPlan, maxTokens: 2500 },
    ];
    return [
      { name: "budgetPlan", schema: S.MoneyBudgetSchema, system: MONEY_PROMPTS.budgetPlan, maxTokens: 2500 },
    ];
  }
  if (p.studio === "tech") {
    const allowed = techAllowedNumbers(p);
    if (p.type === "candidature") return [
      { name: "cv", schema: S.buildCvSchema(allowed), system: TECH_PROMPTS.cv, maxTokens: 3000 },
      { name: "lettre", schema: S.buildLettreSchema(allowed), system: TECH_PROMPTS.lettre, maxTokens: 2500 },
    ];
    return p.type === "etude-de-cas" ? [
      { name: "story", schema: S.buildCaseStorySchema(allowed), system: TECH_PROMPTS.story, maxTokens: 2500 },
      { name: "pitch", schema: S.buildCasePitchSchema(allowed), system: TECH_PROMPTS.pitch },
      { name: "linkedin", schema: S.buildCaseLinkedinSchema(allowed), system: TECH_PROMPTS.linkedin },
    ] : [
      { name: "skills", schema: S.TechSkillsSchema, system: TECH_PROMPTS.skills },
      { name: "questions", schema: S.buildTechQuestionsSchema(allowed), system: TECH_PROMPTS.questions, maxTokens: 3000 },
      { name: "exercises", schema: S.TechExercisesSchema, system: TECH_PROMPTS.exercises },
      { name: "askBack", schema: S.TechAskBackSchema, system: TECH_PROMPTS.askBack },
      { name: "jourj", schema: S.TechDaySchema, system: TECH_PROMPTS.jourj },
    ];
  }
  if (p.studio === "brand") return [
    { name: "strategy", schema: S.BrandStrategySchema, system: BRAND_PROMPTS.strategy },
    { name: "names", schema: S.BrandNamesSchema, system: BRAND_PROMPTS.names },
    { name: "visual", schema: S.BrandVisualSchema, system: BRAND_PROMPTS.visual },
    { name: "products", schema: S.BrandProductsSchema, system: BRAND_PROMPTS.products },
    { name: "packaging", schema: S.BrandPackagingSchema, system: BRAND_PROMPTS.packaging },
    { name: "social", schema: S.BrandSocialSchema, system: BRAND_PROMPTS.social, maxTokens: 2500 },
    { name: "launch", schema: S.BrandLaunchSchema, system: BRAND_PROMPTS.launch },
  ];
  // Cérémonie : les temps remplacent le budget et le déroulé uniques, les rôles de la famille
  // remplacent la checklist, le pagne et les cotisations s'ajoutent.
  if (p.ceremony) return [
    { name: "theme", schema: S.ThemeSchema, system: EVENT_PROMPTS.theme },
    { name: "mood", schema: S.MoodSchema, system: EVENT_PROMPTS.mood },
    { name: "temps", schema: S.buildTempsSchema(p.ceremony.temps.map((t) => t.kind)), system: CEREMONY_PROMPTS.temps, maxTokens: 3500 },
    { name: "pagne", schema: S.PagneSchema, system: CEREMONY_PROMPTS.pagne },
    { name: "cotisations", schema: S.CotisationsSchema, system: CEREMONY_PROMPTS.cotisations, maxTokens: 2000 },
    { name: "roles", schema: S.RolesSchema, system: CEREMONY_PROMPTS.roles, maxTokens: 3000 },
    { name: "shopping", schema: S.ShoppingSchema, system: EVENT_PROMPTS.shopping, maxTokens: 2500 },
    { name: "food", schema: S.FoodSchema, system: EVENT_PROMPTS.food },
    { name: "playlist", schema: S.PlaylistSchema, system: EVENT_PROMPTS.playlist },
    { name: "messages", schema: S.MessagesSchema, system: EVENT_PROMPTS.messages },
    { name: "invitation", schema: S.InvitationSchema, system: EVENT_PROMPTS.invitation },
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
    specs.map((s) => generate({ module: s.name, schema: s.schema, system: s.system, user: userCtx(p), maxTokens: s.maxTokens, userId: p.userId }))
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

/** Catégories de catalogue pertinentes par focus choisi, utilisées pour filtrer ce que voit
    le module shopping (jamais le catalogue entier si le focus est étroit). */
const FOCUS_CATEGORIES: Record<string, BeautyCategory[]> = {
  peau: ["nettoyant", "hydratant", "serum", "spf", "traitement"],
  cheveux: ["cheveux"],
  levres: ["levres"],
  dents: ["dents"],
  corps: ["corps"],
  ongles: ["ongles", "maquillage"],
  // "bien-être" n'a pas sa propre catégorie catalogue (ce sont des rituels, pas des produits
  // à shopper, voir BEAUTY_PROMPTS.selfCare) : sans entrée ici, shoppingCategories tombait à
  // vide et filterBeautyCatalog() retombait sur le catalogue ENTIER (peau, maquillage...) pour
  // un focus "bien-être" seul. "corps" est la catégorie la plus proche des rituels bien-être
  // qu'elle cite déjà (bain, parfum, rasage/épilation) : lait corps, savon, crème mains, parfum.
  "bien-etre": ["corps"],
};

/** Candidats catalogue/conseils filtrés à partir du profil déjà généré : jamais envoyés en
    entier au modèle, toujours calculés côté serveur avant de construire les schémas/prompts
    dynamiques des autres modules Beauty. */
function beautyCandidates(p: Project) {
  const profile = p.modules.profile;
  const empty = { products: [] as ReturnType<typeof filterBeautyCatalog>, advice: [] as ReturnType<typeof filterBeautyAdvice> };
  if (!profile) {
    return {
      products: empty.products, advice: empty.advice, hairAdvice: empty.advice, lipsAdvice: empty.advice,
      oralAdvice: empty.advice, bodyProducts: empty.products, bodyAdvice: empty.advice, selfCareAdvice: empty.advice,
    };
  }
  const base = { peau: profile.peau, objectifs: profile.objectifs };
  const shoppingCategories = [...new Set(p.beautyFocus.flatMap((f) => FOCUS_CATEGORIES[f] ?? []))];
  return {
    products: filterBeautyCatalog({ peau: profile.peau, budget: p.budget }, { max: 18, categories: shoppingCategories.length ? shoppingCategories : undefined }),
    advice: filterBeautyAdvice(base, { max: 16 }),
    hairAdvice: filterBeautyAdvice(base, { max: 10, topics: ["cheveux"] }),
    lipsAdvice: filterBeautyAdvice(base, { max: 8, topics: ["levres"] }),
    oralAdvice: filterBeautyAdvice(base, { max: 8, topics: ["dents"] }),
    bodyProducts: filterBeautyCatalog({ peau: profile.peau, budget: p.budget }, { max: 10, categories: ["corps", "cheveux"] }),
    bodyAdvice: filterBeautyAdvice(base, { max: 8, topics: ["corps"] }),
    selfCareAdvice: filterBeautyAdvice(base, { max: 8, topics: ["self-care", "parfum", "rasage"] }),
  };
}

/** Modules Beauty générés par défaut à la création, selon le focus choisi dans le wizard :
    jamais les dix systématiquement (voir Project.beautyFocus). shopping et getready restent
    toujours générés : même un focus étroit ("seulement les lèvres") veut une liste d'achats
    et un plan de préparation, ce sont des modules transverses, pas une catégorie en soi. */
function defaultBeautyModules(p: Project): string[] {
  const focus = p.beautyFocus;
  const mods: string[] = [];
  if (focus.includes("peau")) mods.push("routine");
  if (focus.includes("cheveux")) mods.push("hairCare");
  if (focus.includes("levres")) mods.push("lipsCare");
  if (focus.includes("dents")) mods.push("oralCare");
  if (focus.includes("corps")) mods.push("bodyCare");
  if (focus.includes("ongles")) mods.push("looks");
  if (focus.includes("bien-etre")) mods.push("selfCare");
  mods.push("shopping", "getready");
  return mods;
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

  const rest = (names ?? defaultBeautyModules(p)).filter((n) => n !== "profile");
  if (rest.length && p.modules.profile) {
    const { products, advice, hairAdvice, lipsAdvice, oralAdvice, bodyProducts, bodyAdvice, selfCareAdvice } = beautyCandidates(p);
    const productIds = products.map((x) => x.id);
    const adviceIds = advice.map((x) => x.id);
    const hairAdviceIds = hairAdvice.map((x) => x.id);
    const lipsAdviceIds = lipsAdvice.map((x) => x.id);
    const oralAdviceIds = oralAdvice.map((x) => x.id);
    const bodyProductIds = bodyProducts.map((x) => x.id);
    const bodyAdviceIds = bodyAdvice.map((x) => x.id);
    const selfCareAdviceIds = selfCareAdvice.map((x) => x.id);
    const routineBounds = { matin: routineStepBounds(p.tempsMatin), soir: routineStepBounds(p.tempsSoir) };
    const hairBounds = hairCareStepBounds(p.tempsCheveux);
    // Lèvres/dents réutilisent les mêmes bornes que la routine visage (même fenêtre "je me
    // prépare"), pas de nouveau champ wizard dédié. Corps garde des bornes fixes modestes.
    const lipsBounds = { daily: routineStepBounds(p.tempsMatin), weekly: { min: 0, max: 2 } };
    const oralBounds = { matin: routineStepBounds(p.tempsMatin), soir: routineStepBounds(p.tempsSoir) };
    const bodyBounds = { daily: { min: 1, max: 3 }, weekly: { min: 1, max: 2 } };
    const specs = ([
      { name: "routine", schema: S.buildRoutineSchema(adviceIds, routineBounds), system: BEAUTY_PROMPTS.routine(advice, routineBounds) },
      { name: "hairCare", schema: S.buildHairCareSchema(hairAdviceIds, hairBounds), system: BEAUTY_PROMPTS.hairCare(hairAdvice, hairBounds) },
      { name: "lipsCare", schema: S.buildLipsCareSchema(lipsAdviceIds, lipsBounds), system: BEAUTY_PROMPTS.lipsCare(lipsAdvice, lipsBounds) },
      { name: "oralCare", schema: S.buildOralCareSchema(oralAdviceIds, oralBounds), system: BEAUTY_PROMPTS.oralCare(oralAdvice, oralBounds) },
      { name: "bodyCare", schema: S.buildBodyCareSchema(bodyProductIds, bodyAdviceIds, bodyBounds), system: BEAUTY_PROMPTS.bodyCare(bodyProducts, bodyAdvice, bodyBounds) },
      { name: "selfCare", schema: S.buildSelfCareSchema(selfCareAdviceIds), system: BEAUTY_PROMPTS.selfCare(selfCareAdvice) },
      { name: "looks", schema: S.LooksSchema, system: BEAUTY_PROMPTS.looks({ wish: p.onglesEnvie, shapeWords: nailShapeWords(p.onglesForme) }), maxTokens: 2500 },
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
        } else if (s.name === "lipsCare") {
          p.modules.lipsCare = {
            daily: value.daily.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
            weekly: value.weekly.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
          };
        } else if (s.name === "oralCare") {
          p.modules.oralCare = {
            matin: value.matin.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
            soir: value.soir.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })),
          };
        } else if (s.name === "bodyCare") {
          const byId = new Map(bodyProducts.map((x) => [x.id, x]));
          const resolveStep = (st: any) => ({
            step: st.step, why: st.why, advices: resolveAdviceIds(st.adviceIds),
            product: st.itemIds?.length ? byId.get(st.itemIds[0]) ?? null : null,
          });
          p.modules.bodyCare = { daily: value.daily.map(resolveStep), weekly: value.weekly.map(resolveStep) };
        } else if (s.name === "selfCare") {
          p.modules.selfCare = { rituals: value.rituals.map((st: any) => ({ ...st, advices: resolveAdviceIds(st.adviceIds) })) };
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
  // En flux (onEach fourni), createProjectStreaming lance les photos lui-même après tous
  // les modules, pour les annoncer comme un seul événement "images".
  if (!onEach) {
    if (names) forgetImages(p, names.flatMap((n) => IMAGE_KEYS_BY_MODULE[n] ?? []));
    await attachImages(p);
  }
  return p;
}

/** Lien public : la page d'invitation d'un Event, la vitrine d'une marque. Posé une fois, il ne
    change plus (un lien déjà envoyé doit rester bon). Vrai s'il vient d'être posé. 10 caractères
    hexadécimaux de suffixe (10^12 combinaisons) : le titre se devine, le suffixe non. */
export function ensureLink(p: Project): boolean {
  if (p.link || (p.studio !== "event" && p.studio !== "brand")) return false;
  p.link = `i/${slugify(p.title)}-${p.id.slice(0, 10)}`;
  return true;
}

/** Tout ce qui est chiffré, daté ou compté est recalculé ici, jamais renvoyé par le modèle. */
export function derive(p: Project) {
  const m = p.modules;
  // Les marques n'avaient pas de lien : leur vitrine n'était visible que par leur propriétaire.
  if (p.studio === "brand") ensureLink(p);
  if (p.studio === "event") {
    if (m.budgetSplit && p.budget != null) {
      const previous: BudgetLine[] = m.budget?.lines ?? [];
      const lines = buildBudget(p.budget, m.budgetSplit.lines);
      lines.forEach((l) => { l.real = previous.find((x) => x.cat === l.cat)?.real ?? 0; });
      m.budget = { total: p.budget, lines, ...budgetTotals(lines, p.budget), perHead: perHead(p.budget, p.guests ?? 1), tier: tierOf(perHead(p.budget, p.guests ?? 1)) };
    }
    if (m.shopping?.groups) m.shoppingList = buildShopping(m.shopping.groups, p.guests ?? 1);
    if (m.schedule?.steps) m.timeline = buildSchedule(p.time ?? "18:00", m.schedule.steps);
    if (p.ceremony) deriveCeremony(p);
    ensureLink(p);
    p.checkTotal =
      (m.checklist?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0) +
      (m.shoppingList ?? []).reduce((n: number, g: any) => n + g.items.length, 0) +
      (m.rolesPlan?.roles ?? []).reduce((n: number, r: any) => n + r.tasks.length, 0);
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
    // "Every Day"/"This Week" ne sont jamais générés par le modèle : une réorganisation
    // déterministe de ce qui existe déjà dans p.modules (voir domain/beautyPlanning.ts).
    m.everyDay = buildEveryDay(p);
    m.thisWeek = buildThisWeek(p);
  }
  if (p.studio === "tech") {
    // Le planning part du jour de création, pas du jour où derive() tourne (à chaque case
    // cochée) : sinon il glisserait chaque jour et les cases cochées changeraient de tâche.
    if (m.skills?.skills) m.revisionPlan = buildRevisionPlan(m.skills.skills, { today: p.createdAt.slice(0, 10), interviewDate: p.date, minutesPerDay: studyMinutes(p.techTemps) });
    if (m.pitch?.parts) m.pitchTiming = buildPitchTiming(m.pitch.parts);
    p.checkTotal =
      (m.revisionPlan?.days ?? []).reduce((n: number, d: any) => n + d.tasks.length, 0) +
      (m.jourj?.groups ?? []).reduce((n: number, g: any) => n + g.items.length, 0) +
      (m.story?.aCompleter?.length ?? 0) +
      (m.cv?.aCompleter?.length ?? 0) + (m.lettre?.aCompleter?.length ?? 0);
  }
  if (p.studio === "money") {
    p.checkTotal =
      (m.budgetPlan?.postes?.length ?? 0) +
      (m.businessPlan?.postesDeCouts?.length ?? 0) +
      (m.savingsPlan?.challenge?.length ?? 0);
  }
  p.progress = progress(p.checked, p.checkTotal, p.guestList.length > 0);
  return p;
}

/** Cérémonie : enveloppes et postes de chaque temps, horaires, pagne, cotisations, rôles.
    Le budget par temps est aussi posé à plat dans m.budget (« Réception · Boissons ») : la
    table Budget, les dépenses réelles (PATCH spent) et l'assistant le lisent sans cas à part. */
function deriveCeremony(p: Project) {
  const m = p.modules, c = p.ceremony!;
  if (m.temps?.temps) {
    m.tempsPlan = buildTemps(m.temps.temps, c.temps, { budget: p.budget, date: p.date });
    if (p.budget != null) {
      const previous: BudgetLine[] = m.budget?.lines ?? [];
      const lines: BudgetLine[] = m.tempsPlan.flatMap((t: ReturnType<typeof buildTemps>[number]) => t.lines.map((l) => {
        const cat = tempsBudgetCat(t.label, l.cat);
        return { cat, share: p.budget ? l.est / p.budget : 0, why: l.why, est: l.est, real: previous.find((x) => x.cat === cat)?.real ?? 0 };
      }));
      const ph = perHead(p.budget, p.guests ?? 1);
      m.budget = { total: p.budget, lines, ...budgetTotals(lines, p.budget), perHead: ph, tier: tierOf(ph) };
    }
  }
  if (m.pagne) m.pagnePlan = buildPagne(m.pagne, p.guests ?? 1, c.pagne, p.date);
  m.cotisationTotals = cotisationTotals(c.cotisations, p.budget);
  if (m.roles?.roles) m.rolesPlan = buildRoles(m.roles.roles, c.assignees, p.date);
}

/** Le projet tel qu'il existe avant tout module : le brief lu par le modèle, puis les choix
    explicites du wizard (overrides) qui l'emportent sur lui. */
const STUDIOS: Project["studio"][] = ["event", "brand", "beauty", "tech", "money"];
const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const strList = (v: unknown, maxItems = 12, max = 60): string[] | null =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, maxItems).map((x) => x.slice(0, max)) : null;
const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;

/** Les seuls champs du wizard qu'un client peut poser à la création, chacun vérifié. Tout le
    reste (id, userId, paidAt, link, modules, guestList...) est ignoré : recopier l'objet du
    client tel quel lui permettait de créer un projet déjà payé, chez quelqu'un d'autre, ou
    avec des modules qui n'ont jamais passé un schéma Zod. */
export function pickOverrides(raw: unknown): Record<string, unknown> {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {
    studio: STUDIOS.includes(o.studio as Project["studio"]) ? o.studio : null,
    type: str(o.type, 40), title: str(o.title, 60),
    palette: S.PaletteKey.safeParse(o.palette).success ? o.palette : null,
    vibe: str(o.vibe, 60), styleDNA: str(o.styleDNA, 200),
    guests: num(o.guests, 1, 100_000), budget: num(o.budget, 0, 10_000_000_000),
    date: str(o.date, 40), place: str(o.place, 120),
    time: typeof o.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time) ? o.time : null,
    contactPhone: str(o.contactPhone, 40),
    peauChoisie: str(o.peauChoisie, 40), cheveuxType: str(o.cheveuxType, 40),
    objectifsChoisis: strList(o.objectifsChoisis), tempsMatin: str(o.tempsMatin, 20),
    tempsSoir: str(o.tempsSoir, 20), tempsCheveux: str(o.tempsCheveux, 20),
    beautyDelegated: strList(o.beautyDelegated), beautyFocus: strList(o.beautyFocus),
    // Normalisés plus bas (parseNailShape, parsePhoto...) : seulement transmis ici.
    onglesForme: o.onglesForme, onglesEnvie: o.onglesEnvie, onglesPhoto: o.onglesPhoto,
    techPoste: o.techPoste, techEntreprise: o.techEntreprise, techTemps: o.techTemps, techCapture: o.techCapture,
    ceremonyTemps: o.ceremonyTemps, ceremonyTresorierNom: o.ceremonyTresorierNom, ceremonyTresorierMomo: o.ceremonyTresorierMomo,
    eventFormatLieu: o.eventFormatLieu,
  };
  for (const k of Object.keys(out)) if (out[k] == null) delete out[k];
  return out;
}

function newProject(userId: string, text: string, brief: S.Brief, overrides: Partial<Project>): Project {
  const now = new Date().toISOString();
  const o = pickOverrides(overrides) as any;
  const resolvedStudio = (o.studio ?? brief.studio) as Project["studio"];
  const resolvedType = o.type ?? brief.type;
  const resolvedTitle = o.title ?? brief.title;
  const resolvedPalette = o.palette ?? brief.palette;
  const p: Project = {
    id: randomBytes(8).toString("hex"),
    userId,
    vibe: o.vibe ?? brief.vibe, currency: brief.currency, raw: text,
    guests: o.guests ?? brief.guests, budget: o.budget ?? brief.budget, date: o.date ?? brief.date,
    time: o.time ?? brief.time, place: o.place ?? brief.place,
    link: null, modules: { brief }, failed: [], checked: {}, checkTotal: 0, progress: 30, guestList: [], reminderScheduledAt: null, reminderSentAt: null, notes: [], styleDNA: o.styleDNA ?? null,
    ...(o.contactPhone ? { contactPhone: String(o.contactPhone).trim() } : {}),
    peauChoisie: o.peauChoisie ?? null, cheveuxType: o.cheveuxType ?? null,
    objectifsChoisis: o.objectifsChoisis ?? null, tempsMatin: o.tempsMatin ?? null,
    tempsSoir: o.tempsSoir ?? null, tempsCheveux: o.tempsCheveux ?? null,
    beautyDelegated: o.beautyDelegated ?? [], beautyFocus: o.beautyFocus?.length ? o.beautyFocus : ["peau"], history: [],
    createdAt: now, updatedAt: now,
    studio: resolvedStudio,
    type: resolvedType,
    title: resolvedTitle,
    palette: resolvedPalette,
    // Après ...overrides : ces champs partent tels quels vers un tiers (prompt texte, ou
    // octets envoyés au fournisseur d'images), la valeur normalisée doit gagner sur la valeur
    // brute du client. Une photo invalide est ignorée sans faire échouer la création.
    onglesForme: parseNailShape(o.onglesForme), onglesEnvie: parseNailWish(o.onglesEnvie),
    onglesPhoto: parsePhoto(o.onglesPhoto),
    techPoste: parseShortText(o.techPoste), techEntreprise: parseShortText(o.techEntreprise),
    techTemps: parseStudyTime(o.techTemps), techCapture: parsePhoto(o.techCapture),
  };
  // Le type Tech décide des modules générés : jamais une valeur hors des trois entrées, qu'il
  // vienne du wizard ou du texte libre lu par le brief (« Make it real »).
  if (p.studio === "tech") p.type = parseTechType(p.type);
  if (p.studio === "money") {
    if (!["budget", "business", "savings"].includes(p.type)) {
      p.type = /business|rentab|marge|vente|commerce/i.test(p.raw) ? "business" : /epargne|urgence|econom|challenge|fonds/i.test(p.raw) ? "savings" : "budget";
    }
  }
  // La cérémonie se lit dans le type (wizard ou brief), jamais dans un objet envoyé tel quel
  // par le client : elle décide du prix du projet.
  const ceremonyKind = p.studio === "event" ? parseCeremony(p.type) : null;
  p.ceremony = ceremonyKind ? newCeremony(ceremonyKind, o.ceremonyTemps, o.ceremonyTresorierNom, o.ceremonyTresorierMomo) : null;
  if (ceremonyKind) p.type = ceremonyKind;
  if (o.eventFormatLieu) (p as any).eventFormatLieu = parseShortText(o.eventFormatLieu, 40);
  return p;
}

export async function createProject(userId: string, text: string, overrides: Partial<Project> = {}) {
  const brief = await readBrief(text, userId);
  const p = newProject(userId, text, brief, overrides);
  tagUsage(p.id, p.studio);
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
  const p = newProject(userId, text, brief, overrides);
  tagUsage(p.id, p.studio);
  await onEvent({ type: "project", project: p });

  if (p.studio === "beauty") {
    await runBeautyModules(p, undefined, async (name) => { await onEvent({ type: "module", name, project: p }); });
  } else {
    const specs = specsFor(p);
    await Promise.all(specs.map(async (s) => {
      try {
        const value = await generate({ module: s.name, schema: s.schema, system: s.system, user: userCtx(p), maxTokens: s.maxTokens, userId: p.userId });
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
    studio: p.studio, title: p.title, guests: p.guests, budget: p.budget, palette: p.palette,
    categories: (p.modules.budget?.lines ?? []).map((l: any) => l.cat),
    invitation: p.modules.invitation?.template, logo: p.modules.visual?.logo,
    ...(p.ceremony ? { ceremonie: CEREMONY_LABEL[p.ceremony.kind], temps: p.ceremony.temps.map((t) => TEMPS_LABEL[t.kind]) } : {}),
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

/** Cérémonie : « la réception » agrandit l'enveloppe d'un temps, « Réception · Boissons » ou
    « Boissons » un poste dans son temps (dans tous les temps qui l'ont, pour le nom seul). */
function scaleTemps(p: Project, cat: string, factor: number) {
  const want = cat.toLowerCase().trim();
  for (const t of p.modules.temps.temps as { kind: keyof typeof TEMPS_LABEL; share: number; lines: { cat: string; share: number }[] }[]) {
    const label = TEMPS_LABEL[t.kind].toLowerCase();
    if (want === label || want === t.kind) { t.share = Math.min(0.9, Math.max(0.05, t.share * factor)); continue; }
    for (const l of t.lines) {
      const full = tempsBudgetCat(TEMPS_LABEL[t.kind], l.cat).toLowerCase();
      if (want === full || want === l.cat.toLowerCase()) l.share = Math.min(0.9, Math.max(0.01, l.share * factor));
    }
  }
}

export async function applyOps(p: Project, ops: S.PatchOp[]) {
  if (ops.length) snapshot(p, labelForOps(ops));
  // Une seule régénération par lot (bouton ou réponse de l'assistant) : sans ça, six opérations
  // « regenerate » d'une même demande coûtaient six appels pour un seul passage de limite.
  let regenerated = false;
  for (const op of ops) {
    switch (op.op) {
      case "setBudget": p.budget = op.value; break;
      case "setGuests": p.guests = op.value; break;
      case "setPalette":
        p.palette = op.value; if (p.modules.visual) p.modules.visual.palette = op.value;
        // Chaque photo est générée dans les couleurs de la palette : toutes sont à refaire.
        forgetImages(p, Object.keys(p.modules.images ?? {}));
        break;
      case "setInvitationTemplate": p.modules.invitation = { ...(p.modules.invitation ?? {}), template: op.value }; break;
      case "setTitle":
        p.title = op.value;
        // Le nom est écrit dans le logo et sur la carte d'invitation : ils sont devenus faux.
        forgetImages(p, p.studio === "brand" ? ["brand", "packaging", "logo"] : ["carte"]);
        break;
      case "setLogo": if (p.modules.visual) p.modules.visual.logo = op.value; break;
      case "scaleCategory": {
        const line = p.modules.budgetSplit?.lines?.find((l: any) => l.cat.toLowerCase() === op.cat.toLowerCase());
        if (line) line.share = Math.max(0.01, line.share * op.factor);
        if (p.modules.temps?.temps) scaleTemps(p, op.cat, op.factor);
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
      case "regenerate":
        if (regenerated) break;
        regenerated = true;
        await (p.studio === "beauty" ? runBeautyModules(p, [op.module]) : runModules(p, [op.module])); break;
    }
  }
  derive(p);
  await attachImages(p);
  p.updatedAt = new Date().toISOString();
  return p;
}

export { AiError };
