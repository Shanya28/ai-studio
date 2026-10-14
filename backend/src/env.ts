import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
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
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:3000",
  /** Origine du frontend (routage par hash, voir frontend/src/state.ts), pour construire le
      lien de réinitialisation de mot de passe envoyé par email. Distincte de publicBaseUrl,
      qui est l'URL de CE backend. */
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  kkiapayPublicKey: process.env.KKIAPAY_PUBLIC_KEY ?? "",
  kkiapaySecret: process.env.KKIAPAY_SECRET ?? "",
  nodeEnv: process.env.NODE_ENV ?? "development",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  resendFrom: process.env.RESEND_FROM_EMAIL ?? "Wura <onboarding@resend.dev>",
  /** Numéro qui reçoit les paiements MTN MoMo tant qu'aucun agrégateur (Kkiapay) n'est branché :
      voir billing/momo-manual-provider.ts. La cliente paie à la main depuis son appli MoMo,
      l'opératrice confirme à la main depuis /admin/paiements. */
  momoManualNumber: process.env.MOMO_MANUAL_NUMBER ?? "",
  /** Autorisée à confirmer les paiements MoMo manuels (voir http/admin.routes.ts). Une seule
      adresse par défaut plutôt qu'une liste vide : mieux vaut un accès qui marche day one
      qu'une route totalement bloquée tant que la variable n'est pas configurée. */
  adminEmails: (process.env.ADMIN_EMAILS ?? "shanyaoniloude@gmail.com").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
};

/** Modes assumés : réel si la clé/config existe, maquette ou manuel sinon. Jamais d'échec silencieux. */
export const aiMode = env.geminiKey ? "gemini" : "mock";
export const storeMode = env.databaseUrl ? "postgres" : "memory";
export const imageMode = env.geminiKey && env.imageGeneration !== "off" ? "gemini" : "mock";
export const paymentMode = (process.env.PAYMENT_PROVIDER as "kkiapay" | "momo_manual" | "sandbox" | undefined) ?? (env.momoManualNumber ? "momo_manual" : "kkiapay");
export const emailMode = env.resendApiKey ? "resend" : "mock";
