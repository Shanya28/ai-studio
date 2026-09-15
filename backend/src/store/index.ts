import type { Project } from "../ai/orchestrator.js";
import { env, storeMode } from "../env.js";
import { memoryStore } from "./memory.js";
import { pgStore } from "./pg.js";

export type User = { id: string; email: string; passwordHash: string; name: string; prefs: Record<string, unknown>; createdAt: string };

export interface Store {
  createUser(u: Omit<User, "id" | "createdAt">): Promise<User>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  updatePrefs(id: string, prefs: Record<string, unknown>): Promise<void>;
  saveProject(p: Project): Promise<Project>;
  listProjects(userId: string): Promise<Project[]>;
  getProject(id: string, userId?: string): Promise<Project | null>;
  getProjectByLink(link: string): Promise<Project | null>;
  deleteProject(id: string, userId: string): Promise<boolean>;
}

export const store: Store = storeMode === "postgres" ? pgStore(env.databaseUrl) : memoryStore();
