import { store } from "../store/index.js";
import { projectAccess, type ProjectAccess } from "../domain/billing.js";
import { BRAND_PREVIEW_MODULES } from "../domain/pricing.js";
import { isPremium } from "./subscription-service.js";
import type { Project } from "../ai/orchestrator.js";

export class ProjectLockedError extends Error {
  projectId: string;
  priceFcfa: number;
  constructor(projectId: string, priceFcfa: number) {
    super("Ce projet est à débloquer pour continuer");
    this.name = "ProjectLockedError";
    this.projectId = projectId;
    this.priceFcfa = priceFcfa;
  }
}

/** Position d'un projet parmi ceux du même studio de la même utilisatrice, par ordre de
    création. Pour un projet pas encore sauvegardé (création en cours), c'est le nombre de
    projets existants du studio : il sera le suivant. */
async function rankOf(userId: string, project: Pick<Project, "id" | "studio" | "createdAt">): Promise<number> {
  const siblings = (await store.listProjects(userId))
    .filter((p) => p.studio === project.studio && p.id !== project.id)
    .filter((p) => p.createdAt < project.createdAt || (p.createdAt === project.createdAt && p.id < project.id));
  return siblings.length;
}

export async function accessFor(userId: string, project: Project): Promise<ProjectAccess> {
  const premium = await isPremium(userId);
  const rank = premium ? 0 : await rankOf(userId, project);
  return projectAccess({ studio: project.studio, rank, paid: !!project.paidAt, premium });
}

/** Ce que le client reçoit : le projet, plus son accès. Un projet verrouillé perd ses modules
    payants avant de partir sur le réseau (pas seulement floutés à l'écran) : Event garde le
    thème et les libellés du moodboard avec sa première photo, de quoi donner envie ; Brand garde
    l'aperçu (positionnement, noms). Les textes complets restent en base, débloqués tels quels
    au paiement, sans regénération. */
export function presentProject(project: Project, access: ProjectAccess): Project & { access: ProjectAccess } {
  if (access.unlocked) return { ...project, access };
  const keep = project.studio === "brand" ? BRAND_PREVIEW_MODULES : ["brief", "theme", "mood"];
  const modules: Record<string, unknown> = {};
  for (const k of keep) if (project.modules[k] !== undefined) modules[k] = project.modules[k];
  if (project.studio === "event" && project.modules.images) modules.images = { mood0: project.modules.images.mood0 ?? null };
  return { ...project, modules, history: [], access };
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
