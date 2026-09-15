import type { Store, User } from "./index.js";
import type { Project } from "../ai/orchestrator.js";

/** Utilisé en développement et dans les tests. Même interface que Postgres. */
export function memoryStore(): Store {
  const users = new Map<string, User>();
  const projects = new Map<string, Project>();
  const id = () => Math.random().toString(36).slice(2, 12);
  return {
    async createUser(u) {
      const user: User = { ...u, id: id(), createdAt: new Date().toISOString() };
      users.set(user.id, user);
      return user;
    },
    async findUserByEmail(email) {
      return [...users.values()].find((u) => u.email === email.toLowerCase()) ?? null;
    },
    async findUserById(uid) { return users.get(uid) ?? null; },
    async updatePrefs(uid, prefs) { const u = users.get(uid); if (u) u.prefs = prefs; },
    async saveProject(p) { projects.set(p.id, p); return p; },
    async listProjects(userId) {
      return [...projects.values()].filter((p) => p.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async getProject(pid, userId) {
      const p = projects.get(pid);
      if (!p || (userId && p.userId !== userId)) return null;
      return p;
    },
    async getProjectByLink(link) { return [...projects.values()].find((p) => p.link === link) ?? null; },
    async deleteProject(pid, userId) {
      const p = projects.get(pid);
      if (!p || p.userId !== userId) return false;
      projects.delete(pid);
      return true;
    },
  };
}
