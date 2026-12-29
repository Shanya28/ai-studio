import { budgetExhausted, userBudgetExhausted } from "../ai/client.js";
import { projectAccess, type ProjectAccess } from "../domain/billing.js";
import { PREVIEW_MODULES, isLaunchFreeActive } from "../domain/pricing.js";
import { isPremium } from "./subscription-service.js";
import type { Project } from "../ai/orchestrator.js";
import { withImageLinks } from "../http/imageLinks.js";

export class ProjectLockedError extends Error {
  projectId: string;
  priceFcfa: number;
  constructor(projectId: string, priceFcfa: number) {
    super(`Cette marque est à débloquer pour continuer (${priceFcfa.toLocaleString("fr-FR")} FCFA, ou avec l'offre Créatrice).`);
    this.name = "ProjectLockedError";
    this.projectId = projectId;
    this.priceFcfa = priceFcfa;
  }
}

export async function accessFor(userId: string, project: Project): Promise<ProjectAccess> {
  return projectAccess({ paid: !!project.paidAt, premium: await isPremium(userId), launchFree: isLaunchFreeActive() });
}

/** Aperçu d'un projet verrouillé : la structure de ce qui est prêt (libellés, nombres), jamais
    les valeurs (prix, textes, photos). Assez pour voir que le projet existe et ce qu'il
    contient, pas assez pour s'en servir. Pur, testé. */
export type ProjectTeaser = {
  products: string[];
  packagingItems: number;
  socialDays: string[];
  captionsCount: number;
  launchPhases: string[];
  photos: number;
};
export function teaserOf(project: Project): ProjectTeaser {
  const m = project.modules;
  const count = (arr: unknown) => Array.isArray(arr) ? arr.length : 0;
  return {
    products: (m.products?.products ?? []).map((x: { name: string }) => x.name),
    packagingItems: count(m.packaging?.items),
    socialDays: (m.social?.calendar ?? []).map((c: { day: string }) => c.day),
    captionsCount: count(m.social?.captions),
    launchPhases: (m.launch?.groups ?? []).map((g: { group: string }) => g.group),
    photos: Object.values(m.images ?? {}).filter(Boolean).length,
  };
}

/** Pourquoi une photo manquante ne se refera pas tout de suite : sa limite du jour, ou le
    plafond de tout le monde. Le frontend l'écrit dans la case au lieu de « Photo non générée »,
    pour qu'elle ne croie pas à une panne. */
export const photosPausedFor = (userId: string): "user" | "all" | null =>
  budgetExhausted() ? "all" : userBudgetExhausted(userId) ? "user" : null;

/** Ce que le client reçoit : le projet, plus son accès. Un projet verrouillé perd ses modules
    payants avant de partir sur le réseau (pas seulement floutés à l'écran) et garde l'aperçu
    (positionnement, noms). À la place, un `teaser` décrit la structure de ce qui attend derrière
    le verrou. Les textes complets restent en base, débloqués tels quels au paiement, sans
    regénération. */
export function presentProject(project: Project, access: ProjectAccess): Project & { access: ProjectAccess; teaser?: ProjectTeaser; photosPaused?: "user" | "all" | null } {
  // Photos en adresses signées, jamais en URI data dans le JSON (voir http/imageLinks.ts).
  if (access.unlocked) return { ...withImageLinks(project), access, photosPaused: photosPausedFor(project.userId) };
  const modules: Record<string, unknown> = {};
  for (const k of PREVIEW_MODULES) if (project.modules[k] !== undefined) modules[k] = project.modules[k];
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
