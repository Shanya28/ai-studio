import type { Project } from "../ai/orchestrator.js";
import { env, storeMode } from "../env.js";
import { memoryStore } from "./memory.js";
import { pgStore, migrate } from "./pg.js";

export type User = { id: string; email: string; passwordHash: string; name: string; prefs: Record<string, unknown>; createdAt: string; emailVerified?: boolean;
  /** Posé à chaque changement de mot de passe : toute session ouverte avant cette date est
      refusée par auth() (middleware.ts), pour qu'un jeton volé ne survive pas à un changement. */
  passwordChangedAt?: string | null;
  /** Le projet Event qui a pris la gratuité du compte (billing/access.ts). Posé une fois, jamais
      libéré : supprimer ce projet ne rend pas le suivant gratuit. */
  freeEventProjectId?: string | null;
  /** Parrainage (billing/referral.ts) : son code à partager, qui l'a parrainée, et quand son
      mois Créatrice offert lui a été accordé (une seule fois). */
  referralCode?: string | null;
  referredBy?: string | null;
  referralRewardAt?: string | null };

export type AiCallRow = {
  userId?: string;
  /** Projet et studio de la requête qui a déclenché l'appel (ai/client.ts, tagUsage). */
  projectId?: string;
  studio?: string;
  failed?: boolean;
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
export type PaymentKind = "subscription" | "project";
export type PaymentMethod = "mtn_momo" | "moov_money" | "card";
export type PaymentProviderId = "sandbox" | "kkiapay" | "momo_manual";

export type PaymentRow = {
  id: string;
  userId: string;
  kind: PaymentKind;
  planCode: PlanCode | null;
  period: BillingPeriod | null;
  /** Projet débloqué à l'unité (kind "project"), null pour un abonnement. */
  projectId: string | null;
  amountFcfa: number;
  provider: PaymentProviderId;
  providerRef: string | null;
  status: PaymentStatus;
  method: PaymentMethod | null;
  createdAt: string;
  updatedAt: string;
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

/* ---------- Retours de test ---------- */
export type FeedbackKind = "bloque" | "bizarre" | "idee" | "aime";
export type FeedbackStatus = "nouveau" | "traite";
export type FeedbackRow = {
  id: string;
  userId: string;
  kind: FeedbackKind;
  message: string;
  /** Code de sa mission de test (frontend/src/lib/missions.ts) et numéro d'étape, si donnés. */
  mission: string | null;
  step: number | null;
  /** Où elle était : la vue, et le projet et son studio quand il y en a un. Posé par l'appli,
      pas tapé par la testeuse. */
  view: string;
  projectId: string | null;
  studio: string | null;
  /** Navigateur et taille d'écran, pour reproduire un écran cassé. */
  device: string;
  screenshot: string | null;
  status: FeedbackStatus;
  createdAt: string;
};

export interface Store {
  createUser(u: Omit<User, "id" | "createdAt">): Promise<User>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  updatePrefs(id: string, prefs: Record<string, unknown>): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  /** Pose freeEventProjectId s'il est encore vide, en une opération (deux créations simultanées
      ne prennent pas chacune la gratuité). Renvoie la valeur finale : ce projet, ou celui qui
      l'avait déjà. */
  claimFreeEvent(userId: string, projectId: string): Promise<string | null>;
  /** Pose le code de parrainage s'il manque (sinon garde l'existant) et le renvoie. */
  ensureReferralCode(userId: string, code: string): Promise<string>;
  findUserByReferralCode(code: string): Promise<User | null>;
  /** Filleules qui comptent : email confirmé et au moins un projet créé. */
  countQualifiedReferrals(userId: string): Promise<number>;
  /** Pose referralRewardAt s'il est vide, en une opération : vrai si c'est cet appel qui l'a posé. */
  claimReferralReward(userId: string): Promise<boolean>;
  /** Cascade sur projects/subscriptions/payments : voir schema.sql (on delete
      cascade) pour Postgres. memory.ts la reproduit à la main, rien n'y étant contraint par FK. */
  deleteUser(id: string): Promise<void>;

  /** Jeton à usage unique, jamais stocké en clair (voir domain/passwordReset.ts pour le hachage) :
      une fuite de la base ne suffit pas à réinitialiser un compte à la place de sa propriétaire. */
  createPasswordReset(userId: string, tokenHash: string, expiresAt: string): Promise<void>;
  consumePasswordReset(tokenHash: string): Promise<{ userId: string } | null>;

  /** Confirmation d'adresse email à l'inscription */
  createEmailVerification(userId: string, email: string, code: string, tokenHash: string, expiresAt: string): Promise<void>;
  /** Lien cliquable de l'email : le jeton (haché) suffit, il est long et aléatoire. */
  consumeEmailVerificationToken(tokenHash: string): Promise<{ userId: string } | null>;
  /** Code à 6 chiffres : toujours avec son email, et compté. Après MAX_VERIFICATION_ATTEMPTS
      codes faux le code est détruit (il faut en redemander un), pour qu'on ne puisse pas
      essayer le million de combinaisons. */
  consumeEmailVerificationCode(email: string, code: string): Promise<{ userId: string } | null>;
  setEmailVerified(userId: string): Promise<void>;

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
  /** Somme des coûts journalisés depuis cette date (0 en mémoire, qui ne journalise rien). */
  aiSpendSince(iso: string): Promise<number>;
  /** La même somme, par compte (plafond par personne, relu au démarrage). */
  aiSpendByUserSince(iso: string): Promise<Record<string, number>>;

  /** Facturation : contrairement à recordAiCall, ces méthodes SONT le chemin critique
      (elles décident de l'accès aux fonctionnalités payantes) et doivent lever en cas d'échec,
      jamais échouer en silence. Voir CLAUDE.md et le plan de phase 1 pour la justification. */
  getSubscription(userId: string): Promise<SubscriptionRow>;
  upsertSubscription(row: SubscriptionRow): Promise<void>;

  createPayment(p: Omit<PaymentRow, "id" | "createdAt" | "updatedAt">): Promise<PaymentRow>;
  getPayment(id: string): Promise<PaymentRow | null>;
  updatePaymentStatus(id: string, status: PaymentStatus, providerRef?: string | null): Promise<PaymentRow>;
  listPayments(userId: string, limit?: number): Promise<PaymentRow[]>;

  /** Revendique un évènement webhook de façon atomique : renvoie true la première fois
      (le traitement peut continuer), false si déjà revendiqué (doublon à ignorer). Utilisé
      comme verrou, pas comme simple journal : appelé avant tout effet de bord, jamais après. */
  claimWebhookEvent(provider: PaymentProviderId, eventId: string, paymentId: string): Promise<boolean>;

  /** File d'attente des paiements MoMo manuels que la cliente dit avoir envoyés, à vérifier
      et confirmer à la main (voir http/admin.routes.ts) : jamais un succès automatique. */
  listPaymentsByStatus(status: PaymentStatus, provider: PaymentProviderId): Promise<PaymentRow[]>;

  /** Retours de test (formulaire « Mon avis ») : supprimés avec le compte. */
  createFeedback(f: Omit<FeedbackRow, "id" | "status" | "createdAt">): Promise<FeedbackRow>;
  /** Les plus récents d'abord. */
  listFeedback(limit?: number): Promise<FeedbackRow[]>;
  /** Faux si ce retour n'existe pas. */
  setFeedbackStatus(id: string, status: FeedbackStatus): Promise<boolean>;
  /** Comptes qui ont tapé un code de mission (prefs.mission), pour l'avancement des tests. */
  listTesters(): Promise<{ email: string; prefs: Record<string, unknown> }[]>;
  /** Chiffres de la vue d'ensemble admin : comptes (dont confirmés), projets par studio. */
  /** Comptes et projets, plus trois signaux d'intérêt calculés sur ce qui est déjà enregistré
      (aucune donnée collectée en plus) : returnedUsers, comptes actifs au moins deux jours UTC
      distincts (création d'un projet ou appel modèle réussi, donc sous-estimé : cocher une case
      ou changer un prix n'est daté nulle part) ; sharedProjects, projets ayant au moins une
      réponse arrivée par le lien public ; referredUsers, comptes confirmés venus par parrainage. */
  countOverview(): Promise<{ users: number; verifiedUsers: number; projects: number; byStudio: Record<string, number>; returnedUsers: number; sharedProjects: number; referredUsers: number }>;
  /** Coût Gemini depuis cette date, par studio : nombre de projets touchés, textes, photos.
      studio null : appels sans projet (lecture de la demande, photos fixes). */
  aiCostByStudio(sinceIso: string): Promise<{ studio: string | null; projects: number; textUsd: number; imageUsd: number; calls: number }[]>;
  /** Santé des appels depuis cette date : textes rejetés, photos non obtenues. */
  aiHealth(sinceIso: string): Promise<{ textCalls: number; textFailed: number; textRepaired: number; imageCalls: number; imageFailed: number }>;
  /** Tous les comptes pour la gestion, du plus récent au plus ancien, avec leur nombre de projets. */
  listAccounts(): Promise<{ id: string; email: string; name: string; createdAt: string; emailVerified: boolean; projects: number; mission: string | null }[]>;
  getSettings(): Promise<Record<string, string>>;
  setSetting(key: string, value: string): Promise<void>;
}

// Bloque tout ce qui importe { store } (donc le démarrage du serveur, voir index.ts) tant que
// les tables ne sont pas créées : rien ne peut servir une requête avant que ce soit prêt.
if (storeMode === "postgres") await migrate(env.databaseUrl);
export const store: Store = storeMode === "postgres" ? pgStore(env.databaseUrl) : memoryStore();
