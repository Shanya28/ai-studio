import type { Store, User, PaymentRow, SubscriptionRow, PaymentStatus, PaymentProviderId, FeedbackRow } from "./index.js";
import type { Project } from "../ai/orchestrator.js";
import { MAX_VERIFICATION_ATTEMPTS, MAX_PENDING_VERIFICATIONS } from "../domain/emailVerification.js";

/** Utilisé en développement et dans les tests. Même interface que Postgres. */
export function memoryStore(): Store {
  const users = new Map<string, User>();
  const projects = new Map<string, Project>();
  const subscriptions = new Map<string, SubscriptionRow>();
  const payments = new Map<string, PaymentRow>();
  const processedWebhooks = new Set<string>();
  const feedback = new Map<string, FeedbackRow>();
  // Borné : assez pour la gestion d'un process de développement ou de test, jamais une fuite.
  const aiCalls: (import("./index.js").AiCallRow & { at: string })[] = [];
  const settings = new Map<string, string>();
  const passwordResets = new Map<string, { userId: string; expiresAt: string }>();
  type EmailVerification = { userId: string; email: string; code: string; tokenHash: string; expiresAt: string; attempts: number };
  /** Par adresse, les codes encore valables, du plus ancien au plus récent (voir pg.ts). */
  const emailVerifications = new Map<string, EmailVerification[]>();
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
    async ensureReferralCode(uid, code) {
      const u = users.get(uid);
      if (!u) return code;
      u.referralCode ??= code;
      return u.referralCode;
    },
    async findUserByReferralCode(code) { return [...users.values()].find((u) => u.referralCode === code) ?? null; },
    async countQualifiedReferrals(uid) {
      return [...users.values()].filter((u) => u.referredBy === uid && u.emailVerified
        && [...projects.values()].some((p) => p.userId === u.id)).length;
    },
    async claimReferralReward(uid) {
      const u = users.get(uid);
      if (!u || u.referralRewardAt) return false;
      u.referralRewardAt = new Date().toISOString();
      return true;
    },
    async claimFreeEvent(uid, projectId) {
      const u = users.get(uid);
      if (!u) return null;
      u.freeEventProjectId ??= projectId;
      return u.freeEventProjectId;
    },
    async updatePassword(uid, passwordHash) { const u = users.get(uid); if (u) { u.passwordHash = passwordHash; u.passwordChangedAt = new Date().toISOString(); } },
    async deleteUser(uid) {
      users.delete(uid);
      for (const u of users.values()) if (u.referredBy === uid) u.referredBy = null;
      for (const [pid, p] of projects) if (p.userId === uid) projects.delete(pid);
      subscriptions.delete(uid);
      for (const [payId, pay] of payments) if (pay.userId === uid) payments.delete(payId);
      for (const [t, r] of passwordResets) if (r.userId === uid) passwordResets.delete(t);
      for (const [em, list] of emailVerifications) if (list.some((v) => v.userId === uid)) emailVerifications.delete(em);
      for (const [fid, f] of feedback) if (f.userId === uid) feedback.delete(fid);
    },

    async createPasswordReset(userId, tokenHash, expiresAt) { passwordResets.set(tokenHash, { userId, expiresAt }); },
    async consumePasswordReset(tokenHash) {
      const r = passwordResets.get(tokenHash);
      passwordResets.delete(tokenHash); // à usage unique même si expiré ou déjà utilisé
      if (!r || r.expiresAt < new Date().toISOString()) return null;
      return { userId: r.userId };
    },

    async createEmailVerification(userId, email, code, tokenHash, expiresAt) {
      const key = email.toLowerCase(), now = new Date().toISOString();
      const kept = (emailVerifications.get(key) ?? []).filter((v) => v.expiresAt >= now).slice(-(MAX_PENDING_VERIFICATIONS - 1));
      const attempts = Math.max(0, ...kept.map((v) => v.attempts));
      emailVerifications.set(key, [...kept, { userId, email: key, code, tokenHash, expiresAt, attempts }]);
    },
    async consumeEmailVerificationToken(tokenHash) {
      for (const [key, list] of emailVerifications) {
        const v = list.find((x) => x.tokenHash === tokenHash);
        if (!v) continue;
        if (v.expiresAt < new Date().toISOString()) {
          emailVerifications.set(key, list.filter((x) => x !== v));
          return null;
        }
        emailVerifications.delete(key);
        const u = users.get(v.userId);
        if (u) u.emailVerified = true;
        return { userId: v.userId };
      }
      return null;
    },
    async consumeEmailVerificationCode(email, code) {
      const key = email.toLowerCase();
      const list = emailVerifications.get(key);
      if (!list?.length) return null;
      const v = list.find((x) => x.code === code);
      if (!v) {
        for (const x of list) x.attempts++;
        if (list.some((x) => x.attempts >= MAX_VERIFICATION_ATTEMPTS)) emailVerifications.delete(key);
        return null;
      }
      if (v.expiresAt < new Date().toISOString()) {
        emailVerifications.set(key, list.filter((x) => x !== v));
        return null;
      }
      emailVerifications.delete(key);
      const u = users.get(v.userId);
      if (u) u.emailVerified = true;
      return { userId: v.userId };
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
    async recordAiCall(c) {
      aiCalls.push({ ...c, at: new Date().toISOString() });
      if (aiCalls.length > 5000) aiCalls.splice(0, aiCalls.length - 5000);
    },
    async aiSpendSince() { return 0; },
    async aiSpendByUserSince(since) {
      const out: Record<string, number> = {};
      for (const c of aiCalls) if (c.userId && c.at >= since) out[c.userId] = (out[c.userId] ?? 0) + c.costUsd;
      return out;
    },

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

    async createFeedback(f) {
      const row: FeedbackRow = { ...f, id: id(), status: "nouveau", createdAt: new Date().toISOString() };
      feedback.set(row.id, row);
      return row;
    },
    async listFeedback(limit = 200) {
      return [...feedback.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },
    async aiCostByStudio(since) {
      const groups = new Map<string | null, { studio: string | null; projects: Set<string>; textUsd: number; imageUsd: number; calls: number }>();
      for (const c of aiCalls) {
        if (c.at < since) continue;
        const key = c.studio ?? null;
        const g = groups.get(key) ?? { studio: key, projects: new Set(), textUsd: 0, imageUsd: 0, calls: 0 };
        if (c.projectId) g.projects.add(c.projectId);
        if (c.module.startsWith("image:")) g.imageUsd += c.costUsd; else g.textUsd += c.costUsd;
        g.calls++;
        groups.set(key, g);
      }
      return [...groups.values()].map((g) => ({ ...g, projects: g.projects.size }));
    },
    async aiHealth(since) {
      const rows = aiCalls.filter((c) => c.at >= since);
      const text = rows.filter((c) => !c.module.startsWith("image:")), img = rows.filter((c) => c.module.startsWith("image:"));
      return { textCalls: text.length, textFailed: text.filter((c) => c.failed).length, textRepaired: text.filter((c) => c.repaired).length,
        imageCalls: img.length, imageFailed: img.filter((c) => c.failed).length };
    },
    async listAccounts() {
      return [...users.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((u) => ({
        id: u.id, email: u.email, name: u.name, createdAt: u.createdAt, emailVerified: !!u.emailVerified,
        projects: [...projects.values()].filter((p) => p.userId === u.id).length,
        mission: typeof u.prefs?.mission === "string" ? u.prefs.mission : null,
      }));
    },
    async getSettings() { return Object.fromEntries(settings); },
    async setSetting(key, value) { settings.set(key, value); },
    async countOverview() {
      const byStudio: Record<string, number> = {};
      for (const p of projects.values()) byStudio[p.studio] = (byStudio[p.studio] ?? 0) + 1;
      const days = new Map<string, Set<string>>();
      const seen = (uid: string | null | undefined, at: string | undefined) => {
        if (!uid || !at) return;
        if (!days.has(uid)) days.set(uid, new Set());
        days.get(uid)!.add(at.slice(0, 10));
      };
      for (const p of projects.values()) seen(p.userId, p.createdAt);
      for (const c of aiCalls) if (!c.failed) seen(c.userId, c.at);
      return {
        users: users.size, verifiedUsers: [...users.values()].filter((u) => u.emailVerified).length, projects: projects.size, byStudio,
        returnedUsers: [...days.values()].filter((d) => d.size >= 2).length,
        sharedProjects: [...projects.values()].filter((p) => (p.guestList ?? []).some((g) => g.via === "lien")).length,
        referredUsers: [...users.values()].filter((u) => u.referredBy && u.emailVerified).length,
      };
    },
    async listTesters() {
      return [...users.values()].filter((u) => u.prefs && "mission" in u.prefs).map((u) => ({ email: u.email, prefs: u.prefs }));
    },
    async setFeedbackStatus(fid, status) {
      const f = feedback.get(fid);
      if (!f) return false;
      f.status = status;
      return true;
    },
  };
}
