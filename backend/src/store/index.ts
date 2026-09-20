import type { Project } from "../ai/orchestrator.js";
import { env, storeMode } from "../env.js";
import { memoryStore } from "./memory.js";
import { pgStore, migrate } from "./pg.js";

export type User = { id: string; email: string; passwordHash: string; name: string; prefs: Record<string, unknown>; createdAt: string };

export type AiCallRow = {
  userId?: string;
  module: string;
  ms: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  repaired: boolean;
};

/* ---------- Facturation ---------- */
export type PlanCode = "free" | "creator";
export type BillingPeriod = "monthly" | "yearly";
export type PaymentStatus = "pending" | "processing" | "successful" | "failed" | "cancelled" | "refunded";
export type PaymentKind = "subscription" | "credit_pack";
export type PaymentMethod = "mtn_momo" | "moov_money" | "card";
export type PaymentProviderId = "sandbox" | "kkiapay" | "momo_manual";

export type PaymentRow = {
  id: string;
  userId: string;
  kind: PaymentKind;
  planCode: PlanCode | null;
  period: BillingPeriod | null;
  packId: string | null;
  amountFcfa: number;
  provider: PaymentProviderId;
  providerRef: string | null;
  status: PaymentStatus;
  method: PaymentMethod | null;
  createdAt: string;
  updatedAt: string;
};

export type CreditLedgerEntry = {
  id: string;
  userId: string;
  delta: number;
  reason: string;
  paymentId: string | null;
  createdAt: string;
};

export type SubscriptionRow = {
  userId: string;
  planCode: PlanCode;
  status: "active" | "expired" | "cancelled";
  startedAt: string | null;
  expiresAt: string | null;
  period: BillingPeriod | null;
  lastPaymentId: string | null;
};

export interface Store {
  createUser(u: Omit<User, "id" | "createdAt">): Promise<User>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  updatePrefs(id: string, prefs: Record<string, unknown>): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  /** Cascade sur projects/subscriptions/payments/credit_ledger : voir schema.sql (on delete
      cascade) pour Postgres. memory.ts la reproduit à la main, rien n'y étant contraint par FK. */
  deleteUser(id: string): Promise<void>;

  /** Jeton à usage unique, jamais stocké en clair (voir domain/passwordReset.ts pour le hachage) :
      une fuite de la base ne suffit pas à réinitialiser un compte à la place de sa propriétaire. */
  createPasswordReset(userId: string, tokenHash: string, expiresAt: string): Promise<void>;
  consumePasswordReset(tokenHash: string): Promise<{ userId: string } | null>;

  saveProject(p: Project): Promise<Project>;
  listProjects(userId: string): Promise<Project[]>;
  getProject(id: string, userId?: string): Promise<Project | null>;
  getProjectByLink(link: string): Promise<Project | null>;
  deleteProject(id: string, userId: string): Promise<boolean>;
  /** Rappels email programmés dont l'heure est passée et jamais encore envoyés (voir
      email/reminders.ts et le minuteur dans index.ts). Traverse tous les projets, pas
      seulement ceux d'une utilisatrice : le minuteur tourne pour tout le monde à la fois. */
  listDueReminders(nowIso: string): Promise<Project[]>;
  /** Journal des appels modèle (table ai_calls). Sert au suivi de coût, pas au chemin critique :
      un échec d'écriture ne doit jamais faire échouer la génération elle-même. */
  recordAiCall(row: AiCallRow): Promise<void>;

  /** Facturation : contrairement à recordAiCall, ces méthodes SONT le chemin critique
      (elles décident de l'accès aux fonctionnalités payantes) et doivent lever en cas d'échec,
      jamais échouer en silence. Voir CLAUDE.md et le plan de phase 1 pour la justification. */
  getSubscription(userId: string): Promise<SubscriptionRow>;
  upsertSubscription(row: SubscriptionRow): Promise<void>;

  createPayment(p: Omit<PaymentRow, "id" | "createdAt" | "updatedAt">): Promise<PaymentRow>;
  getPayment(id: string): Promise<PaymentRow | null>;
  updatePaymentStatus(id: string, status: PaymentStatus, providerRef?: string | null): Promise<PaymentRow>;
  listPayments(userId: string, limit?: number): Promise<PaymentRow[]>;

  getCreditBalance(userId: string): Promise<number>;
  /** Dépense atomique : renvoie false (sans rien écrire) si le solde est insuffisant. */
  spendCredits(userId: string, delta: number, reason: string): Promise<boolean>;
  addCreditLedgerEntry(e: Omit<CreditLedgerEntry, "id" | "createdAt">): Promise<CreditLedgerEntry>;
  listCreditLedger(userId: string, limit?: number): Promise<CreditLedgerEntry[]>;

  /** Revendique un évènement webhook de façon atomique : renvoie true la première fois
      (le traitement peut continuer), false si déjà revendiqué (doublon à ignorer). Utilisé
      comme verrou, pas comme simple journal : appelé avant tout effet de bord, jamais après. */
  claimWebhookEvent(provider: PaymentProviderId, eventId: string, paymentId: string): Promise<boolean>;

  /** File d'attente des paiements MoMo manuels que la cliente dit avoir envoyés, à vérifier
      et confirmer à la main (voir http/admin.routes.ts) : jamais un succès automatique. */
  listPaymentsByStatus(status: PaymentStatus, provider: PaymentProviderId): Promise<PaymentRow[]>;
}

// Bloque tout ce qui importe { store } (donc le démarrage du serveur, voir index.ts) tant que
// les tables ne sont pas créées : rien ne peut servir une requête avant que ce soit prêt.
if (storeMode === "postgres") await migrate(env.databaseUrl);
export const store: Store = storeMode === "postgres" ? pgStore(env.databaseUrl) : memoryStore();
