import "dotenv/config";

const DEV_JWT_SECRET = "dev-secret-change-me";

export const env = {
  port: Number(process.env.PORT ?? 3000),
  /** `||` et pas `??` : une ligne `JWT_SECRET=` vide dans le .env donnerait sinon un secret vide.
      La valeur de repli n'existe que hors production, voir assertProductionConfig(). */
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  /** Une seule clé Google (API Gemini, créée sur aistudio.google.com avec la facturation
      activée) pour les textes ET les photos. Facturation active obligatoire : sur le palier
      gratuit, Google peut utiliser le contenu envoyé pour améliorer ses produits, ce qui
      n'est pas acceptable pour les données des utilisatrices (photo de sa main comprise). */
  geminiKey: process.env.GEMINI_API_KEY ?? "",
  model: process.env.GEMINI_MODEL ?? "gemini-3.8-flash",
  imageModel: process.env.GEMINI_IMAGE_MODEL ?? "gemini-3.1-flash-image",
  /** "off" coupe les photos en gardant les textes réels : `npm run eval` s'en sert pour ne
      pas payer des photos qu'il ne juge pas. */
  imageGeneration: process.env.IMAGE_GENERATION ?? "on",
  databaseUrl: process.env.DATABASE_URL ?? "",
  /** Coupe-circuit : au-delà de cette dépense Gemini dans la journée (UTC, textes et photos, tous
      comptes confondus), plus aucun appel ne part jusqu'au lendemain. Garde-fou contre une
      facture qui s'emballe, pas une politique de quotas (celle-ci reste à décider). 0 = sans plafond. */
  aiDailyBudgetUsd: Number(process.env.AI_DAILY_BUDGET_USD ?? 10),
  /** Même coupe-circuit sur le mois civil (UTC) : une limite totale, pour un budget fixé
      d'avance (période de test). 0 = sans plafond mensuel. Réglable depuis l'espace de gestion. */
  aiMonthlyBudgetUsd: Number(process.env.AI_MONTHLY_BUDGET_USD ?? 0),
  /** Enveloppe par compte sur une période (la période de test) : ce qu'une utilisatrice peut
      dépenser depuis aiUserBudgetSince, quand elle veut. Celle qui l'a vidée est seule arrêtée,
      les autres continuent. 0 = pas d'enveloppe. Ce ne sont pas des crédits de cliente : la
      politique pour les vraies clientes reste à décider (CLAUDE.md). */
  aiUserBudgetUsd: Number(process.env.AI_USER_BUDGET_USD ?? 0),
  /** Début de la période (AAAA-MM-JJ, minuit UTC). Vide : début du mois en cours. */
  aiUserBudgetSince: process.env.AI_USER_BUDGET_SINCE ?? "",
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
  /** Origine du frontend (routage par hash, voir frontend/src/state.ts), pour construire le
      lien de réinitialisation de mot de passe envoyé par email. Distincte de publicBaseUrl,
      qui est l'URL de CE backend. */
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  kkiapayPublicKey: process.env.KKIAPAY_PUBLIC_KEY ?? "",
  /** Les trois clés de l'API KKiaPay (tableau de bord, Développeurs) : publique pour le widget,
      privée et secrète pour relire une transaction côté serveur (billing/kkiapay-verify.ts). */
  kkiapayPrivateKey: process.env.KKIAPAY_PRIVATE_KEY ?? "",
  kkiapaySecret: process.env.KKIAPAY_SECRET ?? "",
  /** Secret de hachage des webhooks (tableau de bord KKiaPay, Webhooks), facultatif. */
  kkiapayWebhookSecret: process.env.KKIAPAY_WEBHOOK_SECRET ?? "",
  nodeEnv: process.env.NODE_ENV ?? "development",
  /** Formulaire « Mon avis » de la période de test (http/feedback.routes.ts). Ouvert par
      défaut ; FEEDBACK=off le ferme (le bouton disparaît, les retours déjà reçus restent lisibles). */
  feedbackOpen: process.env.FEEDBACK !== "off",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  /** Identifiant client OAuth (Google Cloud, Identifiants, type Application Web) du bouton
      « Continuer avec Google ». Public, pas un secret : le code secret du client n'est jamais
      utilisé. Vide : le bouton n'apparaît pas. */
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  resendFrom: process.env.RESEND_FROM_EMAIL ?? "Wura <onboarding@resend.dev>",
  /** Numéro qui reçoit les paiements MTN MoMo tant qu'aucun agrégateur (Kkiapay) n'est branché :
      voir billing/momo-manual-provider.ts. La cliente paie à la main depuis son appli MoMo,
      l'opératrice confirme à la main depuis /admin/paiements. */
  momoManualNumber: process.env.MOMO_MANUAL_NUMBER ?? "",
  /** Autorisée à confirmer les paiements MoMo manuels (voir http/admin.routes.ts). Une seule
      adresse par défaut plutôt qu'une liste vide : mieux vaut un accès qui marche day one
      qu'une route totalement bloquée tant que la variable n'est pas configurée. */
  /** Nombre de proxys devant le serveur (Render en met un) : sans ça, req.ip est l'adresse du
      proxy pour toutes les visiteuses et les limites de débit non connectées deviennent
      globales. 1 par défaut en production, 0 ailleurs (sinon X-Forwarded-For serait falsifiable). */
  trustProxy: Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === "production" ? 1 : 0)),
  adminEmails: (process.env.ADMIN_EMAILS ?? "shanyaoniloude@gmail.com").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
};

/** Modes assumés : réel si la clé/config existe, maquette ou manuel sinon. Jamais d'échec silencieux. */
export const aiMode = env.geminiKey ? "gemini" : "mock";
export const storeMode = env.databaseUrl ? "postgres" : "memory";
export const imageMode = env.geminiKey && env.imageGeneration !== "off" ? "gemini" : "mock";
/** KKiaPay seulement avec sa clé secrète : sans elle, aucun paiement ne peut être vérifié
    auprès de KKiaPay, et le mode ne doit jamais être choisi par défaut. */
export const paymentMode = (process.env.PAYMENT_PROVIDER as "kkiapay" | "momo_manual" | "sandbox" | undefined)
  ?? (env.kkiapaySecret ? "kkiapay" : env.momoManualNumber ? "momo_manual" : "sandbox");
export const emailMode = env.resendApiKey ? "resend" : "mock";

/** Vérifié au démarrage du serveur (index.ts), jamais dans createApp() que les tests appellent :
    en production, une configuration qui ouvrirait une faille empêche de démarrer plutôt que de
    tourner en silence. Renvoie la liste des problèmes, vide si tout va bien. */
export type ConfigCheck = {
  nodeEnv: string; jwtSecret: string; emailMode: string; paymentMode: string;
  kkiapayPublicKey: string; kkiapayPrivateKey: string; kkiapaySecret: string;
  frontendUrl?: string; publicBaseUrl?: string;
};

/** blocking : le serveur refuse de démarrer (une faille ouverte). warnings : une fonction reste
    inactive (personne ne reçoit de code, aucun paiement n'aboutit) sans rien ouvrir, le site
    démarre et le journal le dit. */
export function configProblems(c: ConfigCheck): { blocking: string[]; warnings: string[] } {
  const blocking: string[] = [], warnings: string[] = [];
  if (c.nodeEnv !== "production") return { blocking, warnings };
  if (c.jwtSecret === DEV_JWT_SECRET || c.jwtSecret.length < 32)
    blocking.push("JWT_SECRET manquant ou trop court (32 caractères au moins) : n'importe qui pourrait fabriquer une session.");
  if (c.paymentMode === "kkiapay" && (!c.kkiapaySecret || !c.kkiapayPrivateKey || !c.kkiapayPublicKey))
    blocking.push("Paiement KKiaPay sans ses trois clés (KKIAPAY_PUBLIC_KEY, KKIAPAY_PRIVATE_KEY, KKIAPAY_SECRET).");
  if (c.emailMode === "mock")
    warnings.push("RESEND_API_KEY manquant : aucun code de confirmation ne part, personne ne peut finir son inscription.");
  if (c.paymentMode === "sandbox")
    warnings.push("Aucun moyen de paiement (MOMO_MANUAL_NUMBER ou clés KKiaPay) : aucun paiement ne peut aboutir.");
  const local = /\/\/(localhost|127\.0\.0\.1)/;
  if (c.frontendUrl !== undefined && local.test(c.frontendUrl))
    warnings.push("FRONTEND_URL absent : les liens de confirmation et de mot de passe envoyés par email pointent vers localhost.");
  if (c.publicBaseUrl !== undefined && local.test(c.publicBaseUrl))
    warnings.push("PUBLIC_BASE_URL absent : le retour après paiement pointe vers localhost.");
  return { blocking, warnings };
}

export const productionConfigProblems = () => configProblems({ ...env, emailMode, paymentMode });
