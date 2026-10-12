import type { Store, User, PaymentRow, SubscriptionRow, PaymentStatus, PaymentProviderId } from "./index.js";
import type { Project } from "../ai/orchestrator.js";

/** Utilisé en développement et dans les tests. Même interface que Postgres. */
export function memoryStore(): Store {
  const users = new Map<string, User>();
  const projects = new Map<string, Project>();
  const subscriptions = new Map<string, SubscriptionRow>();
  const payments = new Map<string, PaymentRow>();
  const processedWebhooks = new Set<string>();
  const passwordResets = new Map<string, { userId: string; expiresAt: string }>();
  const emailVerifications = new Map<string, { userId: string; email: string; code: string; tokenHash: string; expiresAt: string }>();
  const id = () => Math.random().toString(36).slice(2, 12);
  return {
    async createUser(u) {
      const user: User = { ...u, id: id(), createdAt: new Date().toISOString(), emailVerified: u.emailVerified ?? false };
      users.set(user.id, user);
      return user;
    },
    async findUserByEmail(email) {
      return [...users.values()].find((u) => u.email === email.toLowerCase()) ?? null;
    },
    async findUserById(uid) { return users.get(uid) ?? null; },
    async updatePrefs(uid, prefs) { const u = users.get(uid); if (u) u.prefs = prefs; },
    async updatePassword(uid, passwordHash) { const u = users.get(uid); if (u) u.passwordHash = passwordHash; },
    async deleteUser(uid) {
      users.delete(uid);
      for (const [pid, p] of projects) if (p.userId === uid) projects.delete(pid);
      subscriptions.delete(uid);
      for (const [payId, pay] of payments) if (pay.userId === uid) payments.delete(payId);
      for (const [t, r] of passwordResets) if (r.userId === uid) passwordResets.delete(t);
      for (const [em, v] of emailVerifications) if (v.userId === uid) emailVerifications.delete(em);
    },

    async createPasswordReset(userId, tokenHash, expiresAt) { passwordResets.set(tokenHash, { userId, expiresAt }); },
    async consumePasswordReset(tokenHash) {
      const r = passwordResets.get(tokenHash);
      passwordResets.delete(tokenHash); // à usage unique même si expiré ou déjà utilisé
      if (!r || r.expiresAt < new Date().toISOString()) return null;
      return { userId: r.userId };
    },

    async createEmailVerification(userId, email, code, tokenHash, expiresAt) {
      emailVerifications.set(email.toLowerCase(), { userId, email: email.toLowerCase(), code, tokenHash, expiresAt });
    },
    async consumeEmailVerification(email, codeOrTokenHash) {
      const normEmail = email.toLowerCase();
      // Cherche soit par email, soit par tokenHash directement si email non fourni
      let matchKey: string | null = null;
      let matchRecord: { userId: string; email: string; code: string; tokenHash: string; expiresAt: string } | null = null;
      if (normEmail && emailVerifications.has(normEmail)) {
        matchKey = normEmail;
        matchRecord = emailVerifications.get(normEmail)!;
      } else {
        for (const [k, v] of emailVerifications.entries()) {
          if (v.tokenHash === codeOrTokenHash || v.code === codeOrTokenHash) {
            matchKey = k;
            matchRecord = v;
            break;
          }
        }
      }
      if (!matchRecord || !matchKey) return null;
      if (matchRecord.code !== codeOrTokenHash && matchRecord.tokenHash !== codeOrTokenHash) return null;
      if (matchRecord.expiresAt < new Date().toISOString()) return null;
      emailVerifications.delete(matchKey);
      const u = users.get(matchRecord.userId);
      if (u) u.emailVerified = true;
      return { userId: matchRecord.userId };
    },
    async setEmailVerified(userId) {
      const u = users.get(userId);
      if (u) u.emailVerified = true;
    },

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
    async listDueReminders(nowIso) {
      return [...projects.values()].filter((p) =>
        p.reminderScheduledAt && !p.reminderSentAt && p.reminderScheduledAt <= nowIso);
    },
    // Rien à persister ici : en mode mémoire, ai/client.ts garde déjà les derniers appels
    // pour GET /projects/_usage/recent, et il n'y a de toute façon rien entre les redémarrages.
    async recordAiCall() {},

    async getSubscription(userId) {
      return subscriptions.get(userId) ?? {
        userId, planCode: "free", status: "active", startedAt: null, expiresAt: null, period: null, lastPaymentId: null,
      };
    },
    async upsertSubscription(row) { subscriptions.set(row.userId, row); },

    async createPayment(p) {
      const now = new Date().toISOString();
      const row: PaymentRow = { ...p, id: id(), createdAt: now, updatedAt: now };
      payments.set(row.id, row);
      return row;
    },
    async getPayment(pid) { return payments.get(pid) ?? null; },
    async updatePaymentStatus(pid, status: PaymentStatus, providerRef) {
      const p = payments.get(pid);
      if (!p) throw new Error("Paiement introuvable");
      p.status = status;
      if (providerRef !== undefined) p.providerRef = providerRef;
      p.updatedAt = new Date().toISOString();
      return p;
    },
    async listPayments(userId, limit = 50) {
      return [...payments.values()].filter((p) => p.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },

    async claimWebhookEvent(provider: PaymentProviderId, eventId) {
      const key = `${provider}:${eventId}`;
      if (processedWebhooks.has(key)) return false;
      processedWebhooks.add(key); // synchrone : pas de fenêtre de course en mode mémoire
      return true;
    },

    async listPaymentsByStatus(status, provider) {
      return [...payments.values()].filter((p) => p.status === status && p.provider === provider)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
  };
}
