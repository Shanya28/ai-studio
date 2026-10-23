import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, requireAdmin, rateLimit, type AuthedRequest } from "./middleware.js";
import { settlePayment } from "../billing/index.js";
import { env, aiMode, storeMode, imageMode, paymentMode, emailMode } from "../env.js";
import { budgetExhausted, dailySpendUsd, monthlySpendUsd, seedUserSpend, userBudgetSinceIso } from "../ai/client.js";
import { emailStats } from "../email/index.js";
import { sendNewVerification } from "./auth.routes.js";
import { applySettings } from "../settings.js";
import { isAdminUser } from "./middleware.js";

/** Réservé à l'opératrice (voir ADMIN_EMAILS, env.ts) : confirmation manuelle des paiements
    MoMo tant qu'aucun agrégateur n'est branché (voir billing/momo-manual-provider.ts), et
    lecture des retours de test. */
export const adminRoutes = Router();
const limit = rateLimit(60, 60 * 1000);

adminRoutes.use(auth, requireAdmin);

/** File d'attente : paiements que la cliente dit avoir envoyés, pas encore vérifiés.
    userEmail ajouté ici (pas dans PaymentRow) pour que l'opératrice sache à qui elle a affaire
    sans appel supplémentaire depuis l'interface. */
adminRoutes.get("/paiements", limit, asyncRoute(async (_req, res) => {
  const rows = await store.listPaymentsByStatus("processing", "momo_manual");
  const withEmail = await Promise.all(rows.map(async (p) => {
    const u = await store.findUserById(p.userId);
    return { ...p, userEmail: u?.email ?? "compte introuvable" };
  }));
  res.json(withEmail);
}));

adminRoutes.post("/paiements/:id/confirmer", limit, asyncRoute(async (req: AuthedRequest, res) => {
  const { outcome } = z.object({ outcome: z.enum(["successful", "failed"]).default("successful") }).parse(req.body);
  const payment = await store.getPayment(req.params.id!);
  if (!payment || payment.provider !== "momo_manual") return res.status(404).json({ error: "Paiement introuvable" });
  if (payment.status !== "processing") return res.json({ ok: true, status: payment.status, alreadyProcessed: true });
  const eventId = `momo-manual-${payment.id}-${Date.now()}`;
  await settlePayment(payment.id, eventId, outcome, "momo_manual", payment.providerRef ?? eventId);
  res.json({ ok: true, status: outcome });
}));

/** Retours de la période de test (feedback.routes.ts), avec l'email de la testeuse. */
adminRoutes.get("/retours", limit, asyncRoute(async (_req, res) => {
  const rows = await store.listFeedback(300);
  const emails = new Map<string, string>();
  for (const id of new Set(rows.map((r) => r.userId))) emails.set(id, (await store.findUserById(id))?.email ?? "compte introuvable");
  res.json(rows.map((r) => ({ ...r, userEmail: emails.get(r.userId)! })));
}));

adminRoutes.post("/retours/:id/statut", limit, asyncRoute(async (req, res) => {
  const { status } = z.object({ status: z.enum(["nouveau", "traite"]) }).parse(req.body);
  if (!(await store.setFeedbackStatus(req.params.id!, status))) return res.status(404).json({ error: "Retour introuvable" });
  res.json({ ok: true, status });
}));

/** Avancement des tests : le code tapé par chaque testeuse et les étapes qu'elle a cochées.
    Lu dans prefs, écrites par le client : un simple suivi, jamais une décision d'accès. */
adminRoutes.get("/testeuses", limit, asyncRoute(async (_req, res) => {
  const rows = await store.listTesters();
  res.json(rows.map((r) => ({
    email: r.email,
    mission: typeof r.prefs.mission === "string" ? r.prefs.mission.slice(0, 4) : null,
    done: Array.isArray(r.prefs.missionDone) ? r.prefs.missionDone.filter((n): n is number => Number.isInteger(n)).slice(0, 20) : [],
  })));
}));

/** Vue d'ensemble de l'espace de gestion : de quoi voir en un coup d'oeil où en est le service.
    La dépense Gemini vient du journal ai_calls (0 en mémoire, qui ne journalise rien). */
adminRoutes.get("/apercu", limit, asyncRoute(async (_req, res) => {
  const now = new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const [counts, spendToday, spendMonth, feedback, pending] = await Promise.all([
    store.countOverview(), store.aiSpendSince(dayStart), store.aiSpendSince(monthStart),
    store.listFeedback(1000), store.listPaymentsByStatus("processing", "momo_manual"),
  ]);
  res.json({
    ...counts,
    spendTodayUsd: Number(spendToday.toFixed(2)), spendMonthUsd: Number(spendMonth.toFixed(2)), dailyBudgetUsd: env.aiDailyBudgetUsd, monthlyBudgetUsd: env.aiMonthlyBudgetUsd,
    feedbackNew: feedback.filter((f) => f.status === "nouveau").length, feedbackTotal: feedback.length,
    paymentsPending: pending.length,
  });
}));

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();

/** Coût réel par studio sur la période : de quoi fixer prix et limites sur des faits. */
adminRoutes.get("/couts", limit, asyncRoute(async (req, res) => {
  const { jours } = z.object({ jours: z.coerce.number().int().min(1).max(365).default(30) }).parse(req.query);
  res.json({ jours, rows: await store.aiCostByStudio(daysAgo(jours)) });
}));

/** Santé du service : modes, coupe-circuit, échecs des 24 dernières heures, emails. */
adminRoutes.get("/sante", limit, asyncRoute(async (_req, res) => {
  res.json({
    modes: { ai: aiMode, store: storeMode, images: imageMode, payments: paymentMode, email: emailMode },
    budget: { exhausted: budgetExhausted(), spentTodayUsd: Number(dailySpendUsd().toFixed(2)), dailyBudgetUsd: env.aiDailyBudgetUsd,
      spentMonthUsd: Number(monthlySpendUsd().toFixed(2)), monthlyBudgetUsd: env.aiMonthlyBudgetUsd,
      userBudgetUsd: env.aiUserBudgetUsd, userBudgetSince: userBudgetSinceIso().slice(0, 10) },
    last24h: await store.aiHealth(daysAgo(1)),
    email: emailStats,
    version: (process.env.RENDER_GIT_COMMIT ?? "").slice(0, 7) || null,
    upSince: new Date(Date.now() - process.uptime() * 1000).toISOString(),
  });
}));

adminRoutes.get("/comptes", limit, asyncRoute(async (_req, res) => {
  const [rows, spent] = await Promise.all([store.listAccounts(), store.aiSpendByUserSince(userBudgetSinceIso())]);
  res.json(rows.map((u) => ({ ...u, isAdmin: env.adminEmails.includes(u.email.toLowerCase()), spentUsd: Number((spent[u.id] ?? 0).toFixed(3)) })));
}));

/** Pour une inscrite qui n'a jamais reçu son code : un nouveau part, l'ancien ne vaut plus. */
adminRoutes.post("/comptes/:id/renvoyer-code", limit, asyncRoute(async (req, res) => {
  const user = await store.findUserById(req.params.id!);
  if (!user) return res.status(404).json({ error: "Compte introuvable" });
  if (user.emailVerified) return res.status(409).json({ error: "Ce compte est déjà confirmé" });
  await sendNewVerification(user);
  res.json({ ok: true });
}));

/** Suppression définitive d'un compte (de test) : l'email doit être retapé, et un compte de
    gestion ne se supprime pas d'ici (il se supprime depuis son propre profil). */
adminRoutes.delete("/comptes/:id", limit, asyncRoute(async (req: AuthedRequest, res) => {
  const { email } = z.object({ email: z.string() }).parse(req.body);
  const user = await store.findUserById(req.params.id!);
  if (!user) return res.status(404).json({ error: "Compte introuvable" });
  if (email.trim().toLowerCase() !== user.email.toLowerCase()) return res.status(400).json({ error: "L'email retapé ne correspond pas" });
  if (isAdminUser(user) || env.adminEmails.includes(user.email.toLowerCase())) return res.status(403).json({ error: "Un compte de gestion ne se supprime pas d'ici" });
  await store.deleteUser(user.id);
  res.json({ ok: true });
}));

/** Interrupteurs : bouton « Mon avis » et plafond Gemini, sans passer par Render. */
const SettingsSchema = z.object({
  feedbackOpen: z.boolean().optional(),
  aiDailyBudgetUsd: z.number().min(0).max(500).optional(),
  aiMonthlyBudgetUsd: z.number().min(0).max(5000).optional(),
  aiUserBudgetUsd: z.number().min(0).max(100).optional(),
  aiUserBudgetSince: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional(),
});
adminRoutes.get("/reglages", limit, asyncRoute(async (_req, res) => {
  res.json({ feedbackOpen: env.feedbackOpen, aiDailyBudgetUsd: env.aiDailyBudgetUsd, aiMonthlyBudgetUsd: env.aiMonthlyBudgetUsd, aiUserBudgetUsd: env.aiUserBudgetUsd, aiUserBudgetSince: userBudgetSinceIso().slice(0, 10) });
}));
adminRoutes.put("/reglages", limit, asyncRoute(async (req, res) => {
  const body = SettingsSchema.parse(req.body);
  const values: Record<string, string> = {};
  if (body.feedbackOpen !== undefined) values.feedback = body.feedbackOpen ? "on" : "off";
  if (body.aiDailyBudgetUsd !== undefined) values.aiDailyBudgetUsd = String(body.aiDailyBudgetUsd);
  if (body.aiMonthlyBudgetUsd !== undefined) values.aiMonthlyBudgetUsd = String(body.aiMonthlyBudgetUsd);
  if (body.aiUserBudgetUsd !== undefined) values.aiUserBudgetUsd = String(body.aiUserBudgetUsd);
  if (body.aiUserBudgetSince !== undefined) values.aiUserBudgetSince = body.aiUserBudgetSince;
  for (const [k, v] of Object.entries(values)) await store.setSetting(k, v);
  applySettings(values);
  // Nouvelle période : chaque compte repart de ce qu'il a dépensé depuis la nouvelle date.
  if (values.aiUserBudgetSince !== undefined) seedUserSpend(await store.aiSpendByUserSince(userBudgetSinceIso()));
  res.json({ feedbackOpen: env.feedbackOpen, aiDailyBudgetUsd: env.aiDailyBudgetUsd, aiMonthlyBudgetUsd: env.aiMonthlyBudgetUsd, aiUserBudgetUsd: env.aiUserBudgetUsd, aiUserBudgetSince: userBudgetSinceIso().slice(0, 10) });
}));
