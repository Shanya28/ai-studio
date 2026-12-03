import { z } from "zod";
import type { SkinType } from "../domain/beautyCatalogData.js";
import { HAIR_TYPES, type HairType, type StepBounds, type HairCareBounds } from "../domain/beautyTime.js";
import { inventedNumbers, stringsOf } from "../domain/techPrep.js";

const SKIN_TYPES: [SkinType, ...SkinType[]] = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];

/* =========================================================================
   Contrats de données. Toute sortie de modèle passe par ici avant d'exister.
   Si la validation échoue, la réponse est rejetée puis réparée, jamais affichée.
   ========================================================================= */

export const PaletteKey = z.enum(["rose-argent", "rose-or", "sauge", "bordeaux", "lavande"]);
export const StudioId = z.enum(["event", "brand", "beauty", "tech", "money"]);

/* ---------- 1. Lecture de la demande (remplace les expressions régulières) ---------- */
export const BriefSchema = z.object({
  studio: StudioId,
  type: z.string().min(2).max(40),
  title: z.string().min(2).max(60),
  guests: z.number().int().min(1).max(500).nullable(),
  budget: z.number().int().min(0).max(100000000).nullable(),
  currency: z.enum(["XOF", "EUR", "USD"]).default("XOF"),
  palette: PaletteKey,
  vibe: z.string().min(3).max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  place: z.string().max(80).nullable(),
  missing: z.array(z.string()).max(6),
});
export type Brief = z.infer<typeof BriefSchema>;

/* ---------- 2. Modules Event ---------- */
export const ThemeSchema = z.object({
  name: z.string().min(2).max(40),
  concept: z.string().min(40).max(400),
  dress: z.string().max(120),
  lighting: z.string().max(120),
  focal: z.string().max(120),
});
export const MoodSchema = z.object({
  tiles: z.array(z.object({
    kind: z.enum(["table", "cake", "flowers", "lights", "drape", "balloons", "jewels"]),
    label: z.string().max(30),
    note: z.string().max(120),
  })).min(5).max(8),
});
/** Le modèle choisit la répartition, jamais les montants : le calcul est fait en TypeScript. */
export const BudgetSplitSchema = z.object({
  lines: z.array(z.object({
    cat: z.string().min(2).max(40),
    share: z.number().min(0.01).max(0.6),
    why: z.string().max(120),
  })).min(4).max(10),
});
export const ShoppingSchema = z.object({
  groups: z.array(z.object({
    group: z.string().max(30),
    items: z.array(z.object({
      label: z.string().max(60),
      perGuest: z.number().min(0).max(10).nullable(),
      fixed: z.number().int().min(0).max(999).nullable(),
    })).min(2).max(10),
  })).min(3).max(6),
});
export const FoodSchema = z.object({
  sections: z.array(z.object({ name: z.string().max(30), items: z.array(z.string().max(80)).min(2).max(8) })).min(3).max(5),
});
/** artists (3 décembre 2026, « ça doit proposer de vrais trucs ») : de vrais artistes par
    moment, jamais de titres de chansons, que le modèle invente volontiers. L'appli en fait des
    liens de recherche YouTube (panels/event.ts), qu'une chanson inventée aurait rendus vides. */
export const PlaylistSchema = z.object({
  blocks: z.array(z.object({
    moment: z.string().max(40),
    mood: z.string().max(120),
    artists: z.array(z.string().min(2).max(40)).min(2).max(4),
  })).min(4).max(8),
});
export const ActivitiesSchema = z.object({ items: z.array(z.string().max(80)).min(3).max(6) });
/** Offsets en minutes depuis l'heure de début : les horaires réels sont calculés en code. */
export const ScheduleSchema = z.object({
  steps: z.array(z.object({ offsetMin: z.number().int().min(0).max(720), label: z.string().max(60) })).min(4).max(10),
});
export const MessagesSchema = z.object({
  whatsapp: z.string().max(700),
  reminder: z.string().max(400),
  caption: z.string().max(300),
  thanks: z.string().max(300),
});
export const ChecklistSchema = z.object({
  groups: z.array(z.object({ group: z.string().max(40), items: z.array(z.string().max(80)).min(2).max(8) })).min(3).max(5),
});
export const InvitationSchema = z.object({
  template: z.enum(["arche", "botanique", "editorial", "monogramme", "confetti"]),
  line1: z.string().max(30),
  line5: z.string().max(60),
});

/* ----- Cérémonies (mariage, dot, baptême) : parts, métrages et décalages, jamais un montant
   final, une quantité, une date ni un horaire (domain/ceremony.ts fait les calculs). ----- */

/** Un élément par temps choisi par l'utilisatrice, ni plus ni moins : les temps sont les siens
    (wizard), le modèle en écrit le contenu. */
export function buildTempsSchema(kinds: string[]) {
  const Kind = nonEmptyEnum(kinds);
  return z.object({
    temps: z.array(z.object({
      kind: Kind,
      share: z.number().min(0.05).max(0.9),
      why: z.string().max(160),
      lines: z.array(z.object({ cat: z.string().min(2).max(40), share: z.number().min(0.01).max(0.9), why: z.string().max(120) })).min(2).max(6),
      steps: z.array(z.object({ offsetMin: z.number().int().min(0).max(720), label: z.string().max(70) })).min(3).max(8),
    })).length(kinds.length),
  }).superRefine((v, ctx) => {
    const missing = kinds.filter((k) => !v.temps.some((t) => t.kind === k));
    if (missing.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `chaque temps doit apparaître une fois, il manque : ${missing.join(", ")}` });
  });
}
export const PagneSchema = z.object({
  tissu: z.string().min(2).max(40),
  description: z.string().min(40).max(300),
  porteurs: z.string().max(140),
  /** Part des invitées qui portent le pagne, métrage par personne, prix estimé d'une pièce de
      6 yards : le nombre de pièces, le coût et le prix par personne sont calculés en code. */
  shareOfGuests: z.number().min(0.1).max(1),
  yardsPerPerson: z.number().min(1).max(12),
  piecePrice: z.number().int().min(2000).max(200000),
  orderDaysBefore: z.number().int().min(7).max(120),
  modeles: z.array(z.string().max(100)).min(2).max(4),
  conseils: z.array(z.string().max(160)).min(2).max(4),
});
/** Aucun montant : les cotisations réelles sont saisies par elle, les totaux faits en code. */
export const CotisationsSchema = z.object({
  appel: z.string().min(80).max(700),
  merci: z.string().min(40).max(400),
  cercles: z.array(z.object({ name: z.string().max(50), why: z.string().max(140) })).min(3).max(6),
  conseils: z.array(z.string().max(160)).min(2).max(4),
});
export const RolesSchema = z.object({
  roles: z.array(z.object({
    role: z.string().min(3).max(50),
    profil: z.string().max(120),
    tasks: z.array(z.object({ label: z.string().max(90), daysBefore: z.number().int().min(0).max(180) })).min(2).max(6),
  })).min(4).max(8),
}).refine((v) => new Set(v.roles.map((r) => r.role.toLowerCase())).size === v.roles.length, {
  // Le nom du rôle sert de clé aux attributions et aux cases cochées.
  message: "deux rôles portent le même nom, donne à chacun un nom distinct",
});

/* ---------- 3. Modules Brand ---------- */
export const BrandStrategySchema = z.object({
  positionnement: z.string().min(40).max(400),
  cible: z.string().max(300),
  promesse: z.string().max(200),
  differenciation: z.string().max(200),
  valeurs: z.array(z.string().max(30)).length(3),
  personnalite: z.array(z.string().max(20)).length(3),
});
export const BrandNamesSchema = z.object({
  names: z.array(z.object({ name: z.string().min(2).max(30), why: z.string().max(160) })).length(3),
  taglines: z.array(z.string().max(60)).length(3),
});
export const BrandVisualSchema = z.object({
  palette: PaletteKey,
  logo: z.enum(["wordmark", "monogramme", "embleme"]),
  typo: z.array(z.string().max(120)).length(2),
  direction: z.string().max(300),
});
export const BrandProductsSchema = z.object({
  products: z.array(z.object({
    name: z.string().max(40),
    price: z.number().int().min(500).max(5000000),
    note: z.string().max(120),
  })).min(3).max(6),
});
export const BrandPackagingSchema = z.object({
  items: z.array(z.object({ name: z.string().max(30), detail: z.string().max(140) })).min(3).max(5),
  unboxing: z.array(z.string().max(80)).min(3).max(6),
});
export const BrandSocialSchema = z.object({
  bio: z.string().max(300),
  captions: z.array(z.string().max(400)).length(3),
  calendar: z.array(z.object({ day: z.string().max(20), idea: z.string().max(120) })).min(5).max(8),
});
export const BrandLaunchSchema = ChecklistSchema;

/* ---------- 4. Modules Beauty ---------- */
/** Si la peau ou le type de cheveux est déjà connu (choix explicite dans l'onboarding), le
    champ devient un z.literal : techniquement impossible pour le modèle de produire une
    autre valeur, quel que soit ce que le texte libre pourrait laisser penser. Sinon, un enum
    ouvert classique (le modèle déduit). Un seul chemin d'appel dans tous les cas : la
    différence vit entièrement dans le schéma et le prompt, jamais dans le flux. */
export function buildProfileSchema(known: { peau?: SkinType | null; cheveux?: HairType | null }) {
  const peauField = known.peau ? z.literal(known.peau) : z.enum(SKIN_TYPES);
  const cheveuxField = known.cheveux ? z.literal(known.cheveux) : z.enum(HAIR_TYPES);
  return z.object({
    peau: peauField,
    cheveux: cheveuxField,
    objectifs: z.array(z.string().max(60)).min(1).max(4),
    style: z.string().max(40),
  });
}
export const LooksSchema = z.object({
  looks: z.array(z.object({
    name: z.string().max(30),
    desc: z.string().max(200),
    steps: z.array(z.string().max(60)).min(3).max(8),
  })).length(3),
  hair: z.array(z.string().max(80)).min(3).max(5),
  /** Plus d'enum de motifs (french/dots/fleur/diag, héritage des dessins SVG) : le modèle
      décrit librement chaque nail art (forme, base, motif, finition) à partir de l'envie de
      l'utilisatrice, et cette description sert de prompt photo (ai/images.ts, nailPrompt).
      Les anciens projets gardent leur champ `style`, encore lu par nailPrompt. */
  nails: z.array(z.object({ name: z.string().max(30), desc: z.string().max(220) })).min(3).max(4),
});

/** Un id hors de la liste fournie est structurellement impossible à produire : le schéma
    le rejette avant même d'atteindre le domaine. Voir CLAUDE.md, "le modèle décide, le
    serveur calcule" : ici, le modèle décide QUELS produits/conseils réels conviennent,
    jamais un nom, un prix ou une source qu'il inventerait. */
const nonEmptyEnum = (ids: string[]) => {
  if (ids.length === 0) throw new Error("Aucun identifiant candidat pour construire ce schéma");
  return z.enum(ids as [string, ...string[]]);
};

/** .min(0).max(2) explicite (pas juste .max(2)) : fabricate() dans ai/mock.ts suppose un
    minimum de 3 éléments si minLength n'est pas défini, ce qui casserait un champ plafonné
    à 2. Un tableau vide est une valeur valide : "aucun conseil pertinent pour cette étape".
    `bounds` vient de domain/beautyTime.ts (routineStepBounds) : le temps disponible borne
    réellement le nombre d'étapes, ce n'est jamais le modèle qui décide de s'arrêter à N. */
export function buildRoutineSchema(adviceIds: string[], bounds: { matin: StepBounds; soir: StepBounds }) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const step = z.object({ step: z.string().max(50), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2) });
  return z.object({
    matin: z.array(step).min(bounds.matin.min).max(bounds.matin.max),
    soir: z.array(step).min(bounds.soir.min).max(bounds.soir.max),
  });
}

/** Même politique que buildRoutineSchema, pour le soin cheveux : trois volets bornés
    indépendamment par le temps cheveux déclaré (domain/beautyTime.ts, hairCareStepBounds).
    Pas de sélection de produits ici (contrairement à shopping) : le soin cheveux reste
    centré sur des gestes + conseils sourcés, shopping reste le seul module qui recommande
    des produits, cheveux compris, pour ne pas dupliquer cette responsabilité. */
export function buildHairCareSchema(adviceIds: string[], bounds: HairCareBounds) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const step = z.object({ step: z.string().max(50), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2) });
  return z.object({
    daily: z.array(step).min(bounds.daily.min).max(bounds.daily.max),
    weekly: z.array(step).min(bounds.weekly.min).max(bounds.weekly.max),
    washDay: z.array(step).min(bounds.washDay.min).max(bounds.washDay.max),
  });
}

/** Lèvres : gestes courts, pas de sélection de produits (le module shopping s'en charge
    s'il y a un vrai besoin), bornes réutilisées de routineStepBounds (même fenêtre "je me
    prépare" que la routine visage, pas de nouveau champ wizard pour un temps dédié lèvres). */
export function buildLipsCareSchema(adviceIds: string[], bounds: { daily: StepBounds; weekly: StepBounds }) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const step = z.object({ step: z.string().max(50), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2) });
  return z.object({
    daily: z.array(step).min(bounds.daily.min).max(bounds.daily.max),
    weekly: z.array(step).min(bounds.weekly.min).max(bounds.weekly.max),
  });
}

/** Dents : matin/soir comme la routine visage, mêmes bornes de temps (tempsMatin/tempsSoir),
    le brossage et le fil dentaire s'ajoutent à la même fenêtre de préparation. */
export function buildOralCareSchema(adviceIds: string[], bounds: { matin: StepBounds; soir: StepBounds }) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const step = z.object({ step: z.string().max(50), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2) });
  return z.object({
    matin: z.array(step).min(bounds.matin.min).max(bounds.matin.max),
    soir: z.array(step).min(bounds.soir.min).max(bounds.soir.max),
  });
}

/** Corps : seul des quatre nouveaux modules à référencer le catalogue (comme shopping),
    le modèle choisit un id de produit réel par étape quand un produit est pertinent, jamais
    un nom ou un prix inventé. `productIds` peut être vide (rare, mais un budget très serré
    combiné à un focus étroit reste possible) : dans ce cas `itemIds` reste un tableau
    toujours vide plutôt que de construire un enum vide, qui lèverait une erreur. */
export function buildBodyCareSchema(productIds: string[], adviceIds: string[], bounds: { daily: StepBounds; weekly: StepBounds }) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const ItemId = productIds.length ? z.array(nonEmptyEnum(productIds)).min(0).max(2) : z.array(z.string()).max(0);
  const step = z.object({ step: z.string().max(50), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2), itemIds: ItemId });
  return z.object({
    daily: z.array(step).min(bounds.daily.min).max(bounds.daily.max),
    weekly: z.array(step).min(bounds.weekly.min).max(bounds.weekly.max),
  });
}

/** Self-care : rituels de bien-être hebdomadaires, peut citer des conseils parfum/rasage
    parmi la liste fournie (jamais une marque de parfum inventée), aucune sélection de
    produit : un rituel ("bain", "moment sans écran") n'est pas un produit à acheter. */
export function buildSelfCareSchema(adviceIds: string[], max = 3) {
  const AdviceId = nonEmptyEnum(adviceIds);
  const step = z.object({ step: z.string().max(60), why: z.string().max(140), adviceIds: z.array(AdviceId).min(0).max(2) });
  return z.object({ rituals: z.array(step).min(1).max(max) });
}

/** Le modèle choisit UNIQUEMENT des id de produits déjà filtrés côté serveur (voir
    domain/beautyCatalog.ts) : jamais un nom de marque ni un prix inventés.
    2 groupes de 2 articles minimum, c'est 4 créneaux : un focus étroit dont le catalogue
    filtré tombe sous 4 (ex. "dents" seul, 3 produits réels) rendrait ce plancher impossible
    à remplir sans répéter un article d'un groupe à l'autre. En dessous de 4 candidats, un
    seul groupe évite cette duplication forcée. */
export function buildBeautyShoppingSchema(productIds: string[]) {
  const ItemId = nonEmptyEnum(productIds);
  if (productIds.length < 4) {
    return z.object({
      groups: z.array(z.object({ group: z.string().max(30), itemIds: z.array(ItemId).min(1).max(productIds.length) })).length(1),
    });
  }
  return z.object({
    groups: z.array(z.object({ group: z.string().max(30), itemIds: z.array(ItemId).min(2).max(6) })).min(2).max(4),
  });
}

export function buildGetReadySchema(adviceIds: string[]) {
  const AdviceId = nonEmptyEnum(adviceIds);
  return z.object({
    groups: z.array(z.object({
      group: z.string().max(40),
      items: z.array(z.string().max(80)).min(2).max(8),
      adviceIds: z.array(AdviceId).min(0).max(2),
    })).min(3).max(5),
  });
}

/* ---------- 5. Modules Tech ---------- */
/** Honnêteté vérifiée par le schéma, pas seulement demandée dans le prompt : un nombre de 10
    ou plus absent de ce qu'elle a écrit fait échouer la validation, et la réparation renvoie
    au modèle la liste exacte des chiffres à retirer (voir ai/client.ts, generate). */
function honest<T extends z.ZodTypeAny>(schema: T, allowed: Set<string>) {
  return schema.superRefine((value, ctx) => {
    const bad = inventedNumbers(stringsOf(value), allowed);
    if (bad.length) ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `chiffres absents du texte de l'utilisatrice : ${bad.join(", ")}. Retire-les ou reformule sans chiffre, ni en chiffres ni en lettres : rien n'est inventé sur elle.`,
    });
  });
}

/** Le modèle pèse les compétences, l'application en tire les minutes et les jours
    (domain/techPrep.ts, buildRevisionPlan). */
export const TechSkillsSchema = z.object({
  skills: z.array(z.object({
    name: z.string().min(2).max(40),
    why: z.string().max(200),
    weight: z.number().min(0.05).max(0.6),
  })).min(3).max(6),
});
export function buildTechQuestionsSchema(allowed: Set<string>) {
  return honest(z.object({
    questions: z.array(z.object({
      kind: z.enum(["technique", "comportementale", "parcours"]),
      question: z.string().min(10).max(220),
      piste: z.string().min(20).max(450),
    })).min(6).max(9),
  }), allowed);
}
export const TechExercisesSchema = z.object({
  items: z.array(z.object({
    title: z.string().max(60),
    statement: z.string().min(20).max(450),
    hint: z.string().max(220),
  })).min(2).max(4),
});
export const TechAskBackSchema = z.object({ questions: z.array(z.string().min(10).max(180)).min(3).max(5) });
export const TechDaySchema = ChecklistSchema;

export function buildCaseStorySchema(allowed: Set<string>) {
  return honest(z.object({
    titre: z.string().min(2).max(60),
    accroche: z.string().max(200),
    probleme: z.string().min(20).max(500),
    role: z.string().min(20).max(500),
    choix: z.array(z.object({ decision: z.string().max(100), pourquoi: z.string().max(240) })).min(2).max(4),
    difficultes: z.array(z.object({ obstacle: z.string().max(160), solution: z.string().max(240) })).min(1).max(3),
    /** .min(0) explicite : sans résultat dans son texte, la liste reste vide plutôt que
        remplie par le modèle (et fabricate() dans ai/mock.ts suppose 3 éléments sinon). */
    resultats: z.array(z.string().max(200)).min(0).max(4),
    apprentissages: z.array(z.string().max(200)).min(1).max(3),
    /** Ce qu'elle pourrait ajouter pour rendre l'étude plus forte : un chiffre à mesurer, une
        capture, un retour d'utilisatrice. C'est ici que va ce qui manque, jamais dans le récit. */
    aCompleter: z.array(z.string().max(200)).min(0).max(3),
  }), allowed);
}
/** Parts du temps de parole : les secondes sont calculées par domain/techPrep.ts. */
export function buildCasePitchSchema(allowed: Set<string>) {
  return honest(z.object({
    parts: z.array(z.object({
      label: z.string().max(40),
      script: z.string().min(20).max(600),
      share: z.number().min(0.05).max(0.6),
    })).min(3).max(5),
  }), allowed);
}
export function buildCaseLinkedinSchema(allowed: Set<string>) {
  return honest(z.object({
    post: z.string().min(200).max(1500),
    hashtags: z.array(z.string().min(2).max(40)).min(3).max(5),
  }), allowed);
}

/* ----- Entrée « Candidature » : CV et lettre, tous métiers ----- */
/** Le CV ne reprend que ce qu'elle a écrit. Une période qu'elle n'a pas donnée reste vide
    (une année inventée est un chiffre de 10 ou plus, refusé par honest) ; ce qui manque va
    dans aCompleter. Pas de coordonnées : l'interface les laisse à remplir par elle. */
export function buildCvSchema(allowed: Set<string>) {
  return honest(z.object({
    titre: z.string().min(2).max(80),
    profil: z.string().min(40).max(420),
    experiences: z.array(z.object({
      poste: z.string().min(2).max(80),
      structure: z.string().max(80),
      periode: z.string().max(40),
      missions: z.array(z.string().max(180)).min(1).max(4),
    })).min(0).max(6),
    formations: z.array(z.object({
      diplome: z.string().min(2).max(100),
      etablissement: z.string().max(100),
      periode: z.string().max(40),
    })).min(0).max(4),
    competences: z.array(z.string().min(2).max(50)).min(2).max(10),
    langues: z.array(z.object({ langue: z.string().max(30), niveau: z.string().max(40) })).min(0).max(4),
    /** Bénévolat, associations, centres d'intérêt : seulement ceux de son texte. */
    extras: z.array(z.string().max(120)).min(0).max(4),
    aCompleter: z.array(z.string().max(200)).min(0).max(4),
  }), allowed);
}
export function buildLettreSchema(allowed: Set<string>) {
  return honest(z.object({
    objet: z.string().min(10).max(140),
    salutation: z.string().min(5).max(60),
    paragraphes: z.array(z.string().min(80).max(700)).min(3).max(4),
    formule: z.string().min(20).max(300),
    aCompleter: z.array(z.string().max(200)).min(0).max(3),
  }), allowed);
}

/* ---------- 6. Assistant : le modèle renvoie des opérations, pas du texte ---------- */
export const PatchOpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("setBudget"), value: z.number().int().min(0) }),
  z.object({ op: z.literal("setGuests"), value: z.number().int().min(1).max(500) }),
  z.object({ op: z.literal("setPalette"), value: PaletteKey }),
  z.object({ op: z.literal("setInvitationTemplate"), value: z.enum(["arche", "botanique", "editorial", "monogramme", "confetti"]) }),
  z.object({ op: z.literal("scaleCategory"), cat: z.string().max(40), factor: z.number().min(0.2).max(3) }),
  z.object({ op: z.literal("scalePrices"), factor: z.number().min(0.2).max(3) }),
  z.object({ op: z.literal("setTitle"), value: z.string().min(2).max(60) }),
  z.object({ op: z.literal("setLogo"), value: z.enum(["wordmark", "monogramme", "embleme"]) }),
  z.object({ op: z.literal("trimRoutine"), value: z.number().int().min(2).max(6) }),
  z.object({ op: z.literal("regenerate"), module: z.string().max(30) }),
]);
export const AssistantSchema = z.object({
  reply: z.string().min(3).max(240),
  focus: z.string().max(20).nullable(),
  ops: z.array(PatchOpSchema).max(6),
});
export type AssistantOut = z.infer<typeof AssistantSchema>;
export type PatchOp = z.infer<typeof PatchOpSchema>;

/* ---------- 7. Modules Money Studio ---------- */
export const MoneyBudgetSchema = z.object({
  revenuEstime: z.number().int().min(0).max(100000000),
  partBesoins: z.number().min(0).max(1),
  partEnvies: z.number().min(0).max(1),
  partEpargne: z.number().min(0).max(1),
  postes: z.array(z.object({
    categorie: z.enum(["besoins", "envies", "epargne"]),
    label: z.string().min(2).max(60),
    montant: z.number().int().min(0).max(50000000),
    part: z.number().min(0).max(1),
    conseil: z.string().max(160),
  })).min(3).max(10),
  enveloppes: z.array(z.object({
    nom: z.string().min(2).max(40),
    canal: z.enum(["MoMo / Mobile Money", "Cash / Espèces", "Compte bancaire / Épargne"]),
    plafondMensuel: z.number().int().min(0),
    frequence: z.string().max(40),
  })).min(2).max(6),
  conseilsOptimisation: z.array(z.string().min(10).max(250)).min(2).max(5),
});
export type MoneyBudget = z.infer<typeof MoneyBudgetSchema>;

export const MoneyBusinessSchema = z.object({
  activite: z.string().min(2).max(80),
  produitOuPrestation: z.string().min(2).max(80),
  coutRevientUnitaire: z.number().int().min(0),
  prixVenteConseille: z.number().int().min(0),
  margeUnitaireFcfa: z.number().int(),
  tauxMargePourcent: z.number().min(0).max(100),
  chargesFixesEstimees: z.number().int().min(0),
  pointMortUnitesParMois: z.number().int().min(0),
  chiffreAffairesSeuil: z.number().int().min(0),
  postesDeCouts: z.array(z.object({
    element: z.string().min(2).max(50),
    montant: z.number().int().min(0),
    type: z.enum(["variable", "fixe"]),
  })).min(2).max(8),
  leviersRentabilite: z.array(z.string().min(10).max(250)).min(2).max(5),
});
export type MoneyBusiness = z.infer<typeof MoneyBusinessSchema>;

export const MoneySavingsSchema = z.object({
  objectif: z.string().min(2).max(80),
  montantCible: z.number().int().min(1000),
  dureeMois: z.number().int().min(1).max(60),
  effortMensuel: z.number().int().min(500),
  coussinSecuriteConseille: z.number().int().min(0),
  challenge: z.array(z.object({
    etape: z.string().min(2).max(40),
    montantPeriode: z.number().int().min(100),
    totalCumule: z.number().int().min(100),
    victoire: z.string().max(100),
  })).min(3).max(12),
  reglesAntiDepenses: z.array(z.string().min(10).max(250)).min(2).max(5),
});
export type MoneySavings = z.infer<typeof MoneySavingsSchema>;
