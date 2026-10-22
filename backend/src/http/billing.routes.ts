import { Router } from "express";
import { z } from "zod";
import { store } from "../store/index.js";
import { asyncRoute, auth, rateLimit, type AuthedRequest } from "./middleware.js";
import { getPricingConfig, planByCode, projectPrice } from "../domain/pricing.js";
import { priceForPlan, yearlySavingsFcfa, yearlySavingsPercent } from "../domain/billing.js";
import { paymentService, paymentProvider, settlePayment, accessFor } from "../billing/index.js";
import { getStatus as getSubscriptionStatus } from "../billing/subscription-service.js";
import { env } from "../env.js";
import { verifyKkiapayTransaction } from "../billing/kkiapay-verify.js";

export const billingRoutes = Router();

/** Lectures fréquentes mais peu coûteuses, contrairement aux routes qui déclenchent un paiement. */
const billingReadLimit = rateLimit(60, 60 * 1000);
const writeLimit = rateLimit(120, 60 * 1000);

/** Public : la section Tarifs doit s'afficher déconnectée. paymentProvider permet au frontend
    de n'afficher que les moyens de paiement réellement câblés (voir checkout.ts : en mode
    momo_manual, seul MTN MoMo est proposé, pas Moov Money ni carte). */
billingRoutes.get("/config", asyncRoute(async (_req, res) => {
  const cfg = getPricingConfig();
  res.json({
    plans: cfg.plans.map((p) => ({ ...p, yearlySavingsFcfa: yearlySavingsFcfa(p), yearlySavingsPercent: yearlySavingsPercent(p) })),
    projectPrices: cfg.projectPrices,
    ceremonyPrice: cfg.ceremonyPrice,
    freeFullProjects: cfg.freeFullProjects,
    launchFree: cfg.launchFree,
    launchFreeUntil: cfg.launchFreeUntil,
    paymentProvider,
    kkiapayPublicKey: env.kkiapayPublicKey,
    kkiapaySandbox: !env.kkiapaySecret || env.nodeEnv !== "production",
  });
}));

billingRoutes.use(auth);

billingRoutes.get("/me", billingReadLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const sub = await getSubscriptionStatus(req.userId!);
  res.json({
    plan: sub.planCode, status: sub.status, startedAt: sub.startedAt, expiresAt: sub.expiresAt,
    period: sub.period,
  });
}));

const CheckoutBody = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("subscription"),
    planCode: z.literal("creator"),
    period: z.enum(["monthly", "yearly"]),
    method: z.enum(["mtn_momo", "moov_money", "card"]),
  }),
  z.object({
    kind: z.literal("project"),
    projectId: z.string().min(1).max(40),
    method: z.enum(["mtn_momo", "moov_money", "card"]),
  }),
]);

/** Le montant est toujours recalculé ici à partir de la table de prix, jamais reçu du client. */
billingRoutes.post("/checkout", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const body = CheckoutBody.parse(req.body);
  // Tant qu'aucun agrégateur n'est branché, seul MTN MoMo a une confirmation manuelle
  // possible (voir momo-manual-provider.ts) : Moov Money et carte resteraient bloqués en
  // "pending" pour toujours si on laissait passer la commande.
  if (paymentProvider === "momo_manual" && body.method !== "mtn_momo")
    return res.status(400).json({ error: "Seul MTN MoMo est disponible pour le moment.", pourUtilisatrice: true });
  let amountFcfa: number;
  let planCode: "creator" | null = null;
  let period: "monthly" | "yearly" | null = null;
  let projectId: string | null = null;
  let description: string;

  if (body.kind === "subscription") {
    const plan = planByCode(body.planCode);
    amountFcfa = priceForPlan(plan, body.period);
    planCode = body.planCode;
    period = body.period;
    description = `Offre Créatrice, ${body.period === "monthly" ? "mensuelle" : "annuelle"}`;
  } else {
    // Déblocage d'un projet : le sien, encore verrouillé, et d'un studio qui se paie (Beauty non).
    const project = await store.getProject(body.projectId, req.userId!);
    if (!project) return res.status(404).json({ error: "Projet introuvable" });
    const access = await accessFor(req.userId!, project);
    if (access.unlocked) return res.status(400).json({ error: "Ce projet est déjà débloqué", pourUtilisatrice: true });
    amountFcfa = projectPrice(project.studio, !!project.ceremony);
    projectId = project.id;
    description = `${project.ceremony ? "Cérémonie" : `Projet ${project.studio === "event" ? "Event" : "Brand"}`} « ${project.title} »`;
  }

  const payment = await store.createPayment({
    userId: req.userId!, kind: body.kind, planCode, period, projectId,
    amountFcfa, provider: paymentProvider, providerRef: null, status: "pending", method: body.method,
  });
  const session = await paymentService.startCheckout({
    paymentId: payment.id, amountFcfa, method: body.method, userId: req.userId!, description,
    returnUrl: `${env.publicBaseUrl}/billing/checkout/${payment.id}`,
  });
  res.status(201).json({
    paymentId: payment.id, amountFcfa, status: session.status,
    redirectUrl: session.redirectUrl, instructions: session.instructions,
  });
}));

billingRoutes.get("/payments", billingReadLimit, asyncRoute(async (req: AuthedRequest, res) => {
  res.json(await store.listPayments(req.userId!));
}));

/** La cliente déclare avoir envoyé le MoMo : passe le paiement en "processing" (file d'attente
    visible depuis /admin/paiements) mais n'octroie jamais rien elle-même, contrairement à
    /_dev/resolve qui, lui, est réservé au bac à sable. reference est ce qu'elle a pu relever
    (nom, numéro, référence de transaction) pour aider l'opératrice à recouper avec son appli. */
billingRoutes.post("/momo/mark-sent", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  if (paymentProvider !== "momo_manual") return res.status(404).json({ error: "Introuvable" });
  const { paymentId, reference } = z.object({
    paymentId: z.string().min(1),
    reference: z.string().max(140).optional(),
  }).parse(req.body);
  const payment = await store.getPayment(paymentId);
  if (!payment || payment.userId !== req.userId) return res.status(404).json({ error: "Paiement introuvable" });
  if (payment.status !== "pending") return res.json({ ok: true, status: payment.status });
  await store.updatePaymentStatus(paymentId, "processing", reference || undefined);
  res.json({ ok: true, status: "processing" });
}));

/** Déclencheur de développement : résout un paiement bac à sable pour tester le parcours
    de bout en bout. Jamais atteignable si un vrai prestataire est configuré ou en production. */
billingRoutes.post("/_dev/resolve", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  if (paymentProvider !== "sandbox" || env.nodeEnv === "production")
    return res.status(404).json({ error: "Introuvable" });
  const { paymentId, outcome } = z.object({
    paymentId: z.string().min(1),
    outcome: z.enum(["successful", "failed", "cancelled"]).default("successful"),
  }).parse(req.body);
  const payment = await store.getPayment(paymentId);
  if (!payment || payment.userId !== req.userId) return res.status(404).json({ error: "Paiement introuvable" });
  // Chaque appel fabrique un eventId différent (rien à rejouer en bac à sable) : c'est le statut
  // du paiement lui-même, pas claimWebhookEvent, qui empêche de le résoudre une seconde fois.
  if (payment.status !== "pending" && payment.status !== "processing")
    return res.json({ ok: true, status: payment.status, alreadyProcessed: true });
  const eventId = `dev-${paymentId}-${Date.now()}`;
  await settlePayment(paymentId, eventId, outcome, "sandbox", eventId);
  res.json({ ok: true, status: outcome });
}));

/** Vérification directe d'une transaction complétée via le widget KKiaPay. */
billingRoutes.post("/kkiapay/verify", writeLimit, asyncRoute(async (req: AuthedRequest, res) => {
  const { paymentId, transactionId } = z.object({
    paymentId: z.string().min(1),
    transactionId: z.string().min(1).max(100),
  }).parse(req.body);

  const payment = await store.getPayment(paymentId);
  if (!payment || payment.userId !== req.userId) return res.status(404).json({ error: "Paiement introuvable" });
  if (payment.status === "successful") return res.json({ ok: true, status: "successful", alreadyProcessed: true });

  if (paymentProvider !== "kkiapay" || payment.provider !== "kkiapay") return res.status(404).json({ error: "Introuvable" });
  const check = await verifyKkiapayTransaction(transactionId, payment);
  if (!check.ok) {
    console.error(`Paiement ${paymentId} refusé : ${check.reason}`);
    return res.status(400).json({ error: "La transaction KKiaPay n'a pas pu être validée.", pourUtilisatrice: true });
  }

  const { alreadyProcessed } = await settlePayment(paymentId, transactionId, "successful", "kkiapay", transactionId);
  // Transaction déjà revendiquée par un autre paiement : une même transaction ne paie qu'une fois.
  if (alreadyProcessed && (await store.getPayment(paymentId))?.status !== "successful")
    return res.status(409).json({ error: "Cette transaction a déjà servi à un autre paiement.", pourUtilisatrice: true });
  res.json({ ok: true, status: "successful" });
}));

/** Monté séparément dans index.ts, avec express.raw() en amont du parseur JSON global,
    car la vérification de signature a besoin du corps brut. Pas de middleware auth ici :
    trafic serveur à serveur, authentifié par la signature elle-même. */
export const billingWebhookHandler = asyncRoute(async (req, res) => {
  let event;
  try {
    event = paymentService.verifyWebhookSignature(req.body as Buffer, req.headers as Record<string, string | string[] | undefined>);
  } catch {
    return res.status(401).json({ error: "Signature de webhook invalide" });
  }
  // Seule une réussite relue chez KKiaPay règle le paiement : un webhook « échec » ne change
  // rien (le paiement reste en attente et peut encore aboutir), un webhook « réussite » dont la
  // transaction ne confirme pas est refusé.
  const payment = event.paymentId ? await store.getPayment(event.paymentId) : null;
  if (!payment || payment.provider !== paymentProvider) return res.json({ received: true, ignored: "paiement inconnu" });
  if (event.status !== "successful") return res.json({ received: true });
  const check = await verifyKkiapayTransaction(event.eventId, payment);
  if (!check.ok) return res.status(400).json({ error: check.reason });
  await settlePayment(payment.id, event.eventId, "successful", paymentProvider, event.providerRef);
  res.json({ received: true });
});
