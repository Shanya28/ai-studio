import { store } from "../store/index.js";
import { budgetExhausted, userBudgetExhausted } from "../ai/client.js";
import { projectAccess, type ProjectAccess } from "../domain/billing.js";
import { BRAND_PREVIEW_MODULES, isLaunchFreeActive } from "../domain/pricing.js";
import { isPremium } from "./subscription-service.js";
import type { Project } from "../ai/orchestrator.js";
import { withImageLinks } from "../http/imageLinks.js";

export class ProjectLockedError extends Error {
  projectId: string;
  priceFcfa: number;
  constructor(projectId: string, priceFcfa: number) {
    super(`Ce projet est à débloquer pour continuer (${priceFcfa.toLocaleString("fr-FR")} FCFA, ou avec l'offre Créatrice).`);
    this.name = "ProjectLockedError";
    this.projectId = projectId;
    this.priceFcfa = priceFcfa;
  }
}

/** Position d'un projet parmi ceux du même studio de la même utilisatrice, par ordre de
    création. Pour un projet pas encore sauvegardé (création en cours), c'est le nombre de
    projets existants du studio : il sera le suivant. Les cérémonies ne comptent pas : elles ne
    sont jamais offertes, elles ne prennent donc pas la place de l'Event gratuit. */
async function rankOf(userId: string, project: Pick<Project, "id" | "studio" | "createdAt">): Promise<number> {
  const siblings = (await store.listProjects(userId))
    .filter((p) => p.studio === project.studio && p.id !== project.id && !p.ceremony)
    .filter((p) => p.createdAt < project.createdAt || (p.createdAt === project.createdAt && p.id < project.id));
  return siblings.length;
}

/** Rang d'un Event ordinaire : 0 seulement pour celui qui a pris la gratuité du compte. Compter
    les projets encore présents (rankOf seul) laissait supprimer l'Event gratuit pour rendre le
    suivant gratuit, indéfiniment. Le premier Event à rang 0 la prend, pour toujours ; un compte
    d'avant cette règle la donne à son plus ancien Event encore présent. */
async function eventRank(userId: string, project: Project): Promise<number> {
  const user = await store.findUserById(userId);
  let claimed = user?.freeEventProjectId ?? null;
  if (!claimed) {
    const rank = await rankOf(userId, project);
    if (rank > 0) return rank;
    claimed = await store.claimFreeEvent(userId, project.id);
  }
  return claimed === project.id ? 0 : 1;
}

export async function accessFor(userId: string, project: Project): Promise<ProjectAccess> {
  const premium = await isPremium(userId);
  const rank = premium ? 0
    : project.studio === "event" && !project.ceremony ? await eventRank(userId, project)
    : await rankOf(userId, project);
  return projectAccess({
    studio: project.studio,
    rank,
    paid: !!project.paidAt,
    premium,
    ceremony: !!project.ceremony,
    launchFree: isLaunchFreeActive(),
  });
}

/** Aperçu d'un projet verrouillé : la structure de ce qui est prêt (catégories, libellés,
    nombres), jamais les valeurs (montants, quantités, textes, photos). Assez pour voir que le
    projet existe et ce qu'il contient, pas assez pour s'en servir. Pur, testé. */
export type ProjectTeaser = {
  budgetCategories: string[];
  shoppingGroups: { group: string; count: number }[];
  foodSections: { name: string; count: number }[];
  scheduleSteps: number;
  messages: string[];
  checklistCount: number;
  activitiesCount: number;
  playlistMoments: string[];
  products: string[];
  packagingItems: number;
  socialDays: string[];
  captionsCount: number;
  launchPhases: string[];
  photos: number;
  /** Cérémonie seulement : les temps, le nombre de rôles, et si le pagne est prêt. */
  temps: string[];
  rolesCount: number;
  pagne: boolean;
};
export function teaserOf(project: Project): ProjectTeaser {
  const m = project.modules;
  const count = (arr: unknown) => Array.isArray(arr) ? arr.length : 0;
  return {
    budgetCategories: (m.budgetSplit?.lines ?? []).map((l: { cat: string }) => l.cat),
    shoppingGroups: (m.shopping?.groups ?? []).map((g: { group: string; items: unknown[] }) => ({ group: g.group, count: count(g.items) })),
    foodSections: (m.food?.sections ?? []).map((s: { name: string; items: unknown[] }) => ({ name: s.name, count: count(s.items) })),
    scheduleSteps: count(m.schedule?.steps),
    messages: m.messages ? ["Invitation WhatsApp", "Rappel (J-2)", "Caption Instagram", "Remerciement"] : [],
    checklistCount: (m.checklist?.groups ?? []).reduce((n: number, g: { items: unknown[] }) => n + count(g.items), 0),
    activitiesCount: count(m.activities?.items),
    playlistMoments: (m.playlist?.blocks ?? []).map((b: { moment: string }) => b.moment),
    products: (m.products?.products ?? []).map((x: { name: string }) => x.name),
    packagingItems: count(m.packaging?.items),
    socialDays: (m.social?.calendar ?? []).map((c: { day: string }) => c.day),
    captionsCount: count(m.social?.captions),
    launchPhases: (m.launch?.groups ?? []).map((g: { group: string }) => g.group),
    photos: Object.values(m.images ?? {}).filter(Boolean).length,
    temps: (m.tempsPlan ?? []).map((t: { label: string }) => t.label),
    rolesCount: count(m.roles?.roles),
    pagne: !!m.pagne,
  };
}

/** Ce que le client reçoit : le projet, plus son accès. Un projet verrouillé perd ses modules
    payants avant de partir sur le réseau (pas seulement floutés à l'écran) : Event garde le
    thème et les libellés du moodboard avec sa première photo, de quoi donner envie ; Brand garde
    l'aperçu (positionnement, noms). À la place, un `teaser` décrit la structure de ce qui
    attend derrière le verrou. Les textes complets restent en base, débloqués tels quels au
    paiement, sans regénération. */
/** Pourquoi une photo manquante ne se refera pas tout de suite : sa limite du jour, ou le
    plafond de tout le monde. Le frontend l'écrit dans la case au lieu de « Photo non générée »,
    pour qu'elle ne croie pas à une panne. */
export const photosPausedFor = (userId: string): "user" | "all" | null =>
  budgetExhausted() ? "all" : userBudgetExhausted(userId) ? "user" : null;

export function presentProject(project: Project, access: ProjectAccess): Project & { access: ProjectAccess; teaser?: ProjectTeaser; photosPaused?: "user" | "all" | null } {
  // Photos en adresses signées, jamais en URI data dans le JSON (voir http/imageLinks.ts).
  if (access.unlocked) return { ...withImageLinks(project), access, photosPaused: photosPausedFor(project.userId) };
  const keep = project.studio === "brand" ? BRAND_PREVIEW_MODULES : ["brief", "theme", "mood"];
  const modules: Record<string, unknown> = {};
  for (const k of keep) if (project.modules[k] !== undefined) modules[k] = project.modules[k];
  if (project.studio === "event" && project.modules.images) modules.images = { mood0: project.modules.images.mood0 ?? null };
  return { ...withImageLinks({ ...project, modules, history: [] }), access, teaser: teaserOf(project) };
}

export async function serveProject(userId: string, project: Project) {
  return presentProject(project, await accessFor(userId, project));
}

/** À appeler avant toute action IA ou modification sur un projet (régénération, opérations,
    assistant) : une utilisatrice ne travaille pas sur un projet qu'elle n'a pas débloqué. */
export async function requireUnlocked(userId: string, project: Project): Promise<ProjectAccess> {
  const access = await accessFor(userId, project);
  if (!access.unlocked) throw new ProjectLockedError(project.id, access.priceFcfa ?? 0);
  return access;
}
