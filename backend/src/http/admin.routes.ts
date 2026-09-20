import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, requireAdmin, rateLimit, type AuthedRequest } from "./middleware.js";
import { settlePayment } from "../billing/index.js";

/** Réservé à l'opératrice (voir ADMIN_EMAILS, env.ts) : confirmation manuelle des paiements
    MoMo tant qu'aucun agrégateur n'est branché (voir billing/momo-manual-provider.ts). */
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
