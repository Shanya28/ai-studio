import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, requireAdmin, rateLimit, type AuthedRequest } from "./middleware.js";
import { settlePayment } from "../billing/index.js";
import { env } from "../env.js";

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
    spendTodayUsd: Number(spendToday.toFixed(2)), spendMonthUsd: Number(spendMonth.toFixed(2)), dailyBudgetUsd: env.aiDailyBudgetUsd,
    feedbackNew: feedback.filter((f) => f.status === "nouveau").length, feedbackTotal: feedback.length,
    paymentsPending: pending.length,
  });
}));
