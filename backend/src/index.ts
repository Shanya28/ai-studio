import express from "express";
import { env, aiMode, storeMode, imageMode, paymentMode, emailMode, productionConfigProblems } from "./env.js";
import { authRoutes } from "./http/auth.routes.js";
import { projectRoutes } from "./http/projects.routes.js";
import { publicRoutes } from "./http/public.routes.js";
import { billingRoutes, billingWebhookHandler } from "./http/billing.routes.js";
import { adminRoutes } from "./http/admin.routes.js";
import { feedbackRoutes } from "./http/feedback.routes.js";
import { imageRoutes } from "./http/images.routes.js";
import { errorHandler } from "./http/middleware.js";
import { checkAndSendDueReminders } from "./email/reminders.js";
import { store } from "./store/index.js";
import { seedDailySpend, seedMonthlySpend, seedUserSpend, userBudgetSinceIso, withUsageContext } from "./ai/client.js";
import { applySettings } from "./settings.js";

export function createApp() {
  const app = express();
  if (env.trustProxy > 0) app.set("trust proxy", env.trustProxy);
  // Le webhook a besoin du corps brut pour vérifier une signature : il est monté avant
  // le parseur JSON global, qui consommerait sinon le flux pour tout le reste de l'app.
  app.post("/billing/webhook", express.raw({ type: "*/*", limit: "256kb" }), billingWebhookHandler);

  app.use(express.json({ limit: "256kb" }));
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    next();
  });
  app.options("*", (_req, res) => res.sendStatus(204));
  // Un contexte par requête : les appels Gemini qu'elle déclenche sont rattachés à son projet
  // (coût par projet, espace de gestion).
  app.use((_req, _res, next) => withUsageContext(next));

  app.get("/health", (_req, res) => res.json({ ok: true, ai: aiMode, store: storeMode, images: imageMode, payments: paymentMode, email: emailMode }));
  app.use("/auth", authRoutes);
  app.use("/projects", projectRoutes);
  app.use("/public", publicRoutes);
  app.use("/billing", billingRoutes);
  app.use("/admin", adminRoutes);
  app.use("/feedback", feedbackRoutes);
  app.use("/img", imageRoutes);
  app.use(errorHandler);
  return app;
}

const isMain = process.argv[1]?.endsWith("index.ts") || process.argv[1]?.endsWith("index.js");
if (isMain) {
  const { blocking, warnings } = productionConfigProblems();
  if (warnings.length) console.warn("Configuration incomplète, fonctions inactives :\n- " + warnings.join("\n- "));
  if (blocking.length) {
    console.error("Démarrage refusé, configuration de production dangereuse :\n- " + blocking.join("\n- "));
    process.exit(1);
  }
  createApp().listen(env.port, () => {
    console.log(`Wura API sur http://localhost:${env.port}`);
    console.log(`Modèle : ${aiMode === "gemini" ? env.model : "maquette (pas de clé GEMINI_API_KEY)"} | Stockage : ${storeMode} | Images : ${imageMode === "gemini" ? env.imageModel : "aucune (pas de clé GEMINI_API_KEY, ou IMAGE_GENERATION=off)"} | Paiements : ${paymentMode}`);
  });
  // Le coupe-circuit IA reprend la dépense déjà faite aujourd'hui (ai_calls en Postgres).
  store.aiSpendSince(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z")
    .then((usd) => seedDailySpend(usd))
    .catch((err) => console.error("Lecture de la dépense IA du jour échouée :", err));
  store.aiSpendSince(new Date().toISOString().slice(0, 7) + "-01T00:00:00.000Z")
    .then((usd) => seedMonthlySpend(usd))
    .catch((err) => console.error("Lecture de la dépense IA du mois échouée :", err));
  // Réglages changés depuis l'espace de gestion (table settings) : ils priment sur Render.
  // L'enveloppe de chaque compte se relit ensuite, sur la période qu'ils fixent.
  store.getSettings().then(applySettings).then(() => store.aiSpendByUserSince(userBudgetSinceIso()))
    .then((byUser) => seedUserSpend(byUser))
    .catch((err) => console.error("Lecture de la dépense IA par compte échouée :", err));
  // Jamais dans createApp() : un minuteur créé à chaque appel (les tests appellent createApp()
  // des dizaines de fois) fuirait d'une exécution à l'autre sans jamais être arrêté.
  setInterval(() => { checkAndSendDueReminders().catch((err) => console.error("Envoi des rappels échoué :", err)); }, 60_000);
}
