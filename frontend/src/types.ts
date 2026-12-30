export type PaletteKey = "rose-argent" | "rose-or" | "sauge" | "bordeaux" | "lavande";

export interface Palette {
  name: string;
  c: [string, string, string, string, string];
}

/** Miroir du type Project du backend (backend/src/ai/orchestrator.ts).
    modules reste en Record<string, any> : ce sont des sorties de modèle déjà validées
    côté serveur par des schémas Zod, mais dont la forme varie par module. */
export interface Project {
  id: string;
  /** Envoyé par le serveur (billing/access.ts) : les photos manquantes ne se referont pas avant demain. */
  photosPaused?: "user" | "all" | null;
  /** Vraie photo de chaque produit de la vitrine, par nom normalisé (lib/productPhotos.ts),
      en adresse /img signée (jamais l'URI data). */
  productPhotos?: Record<string, string>;
  studio: "brand";
  /** Ce que vend la marque (BRAND_TYPES, lib/palettes.ts). */
  type: string;
  title: string;
  palette: PaletteKey;
  vibe: string;
  currency: "XOF";
  place: string | null;
  link: string | null;
  modules: Record<string, any>;
  failed: string[];
  checked: Record<string, boolean>;
  checkTotal: number;
  progress: number;
  notes: BoardNote[];
  /** Choisi par l'utilisatrice au démarrage, jamais déduit par le modèle. */
  styleDNA: string | null;
  /** Réglages de sa boutique, voir ShopSettings. */
  shop?: ShopSettings;
  /** Contact téléphonique / WhatsApp commercial pour les commandes directes */
  contactPhone?: string | null;
  /** 5 dernières versions, la plus récente en tête. Voir backend/src/ai/orchestrator.ts. */
  history: ProjectVersion[];
  /** Décidé par le serveur (backend/src/domain/billing.ts, projectAccess) et joint à chaque
      réponse : un projet verrouillé arrive déjà expurgé de ses modules payants, le client
      n'a rien à cacher lui-même, seulement à expliquer et proposer le déblocage. */
  access?: ProjectAccess;
  /** Présent seulement sur un projet verrouillé : la structure de ce qui attend derrière le
      verrou (voir views/locked.ts), jamais une valeur. */
  teaser?: ProjectTeaser;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectVersion {
  id: string;
  label: string;
  createdAt: string;
}

/** Note libre du Creative Board : jamais générée par le modèle. Position en pourcentage
    du board (0-100), pas en pixels, pour rester juste quelle que soit la taille d'écran. */
export interface BoardNote {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
}

/** Miroir de StreamEvent côté backend (backend/src/ai/orchestrator.ts). */
export type StreamEvent =
  | { type: "project"; project: Project }
  | { type: "module"; name: string; project: Project }
  | { type: "done"; project: Project }
  | { type: "error"; message: string; pourUtilisatrice?: boolean };

export interface User {
  id: string;
  email: string;
  name: string;
  emailVerified?: boolean;
  prefs?: Record<string, unknown>;
  /** Affiche les liens de l'espace admin ; la vraie garde reste côté serveur (requireAdmin). */
  isAdmin?: boolean;
  /** Bouton « Mon avis » de la période de test (FEEDBACK=off côté serveur le retire). */
  feedbackOpen?: boolean;
}

export interface DraftState {
  text: string;
  title: string;
  palette: PaletteKey;
  vibe: string;
  host: string;
  styleDNA: string | null;
  contactPhone?: string | null;
  avatarIcon?: string;
  avatarPhoto?: string | null;
  /** Page Créer : couleurs et style qu'elle a choisis. Absents, Wura choisit d'après son idée. */
  pickPalette?: PaletteKey | null;
  pickVibe?: string | null;
}

export interface AuthFormState {
  mode: "login" | "register" | "forgot" | "verify";
  email: string;
  password: string;
  name: string;
  verificationCode?: string;
  verificationSent?: boolean;
  /** Case à cocher active, jamais une phrase passive sous le bouton : preuve d'un
      consentement explicite aux CGU/confidentialité, opposable en cas de contrôle. */
  legalAccepted: boolean;
  /** Vrai une fois la demande de lien envoyée (mode "forgot") : remplace le formulaire par
      le message de confirmation, jamais une nouvelle page. */
  forgotSent: boolean;
  error: string | null;
  busy: boolean;
}

export interface FlashState {
  id: string;
  text: string;
}

/* ---------- Facturation : miroir de backend/src/http/billing.routes.ts ---------- */
export type PlanCode = "free" | "creator";
export type BillingPeriod = "monthly" | "yearly";
export type PaymentMethod = "mtn_momo" | "moov_money" | "card";
export type PaymentStatus = "pending" | "processing" | "successful" | "failed" | "cancelled" | "refunded";

export interface PlanDef {
  code: PlanCode;
  label: string;
  priceMonthlyFcfa: number;
  priceYearlyFcfa: number;
  features: string[];
  yearlySavingsFcfa: number;
  yearlySavingsPercent: number;
}

export interface ProjectTeaser {
  products: string[];
  packagingItems: number;
  socialDays: string[];
  captionsCount: number;
  launchPhases: string[];
  photos: number;
}

export interface ProjectAccess {
  unlocked: boolean;
  reason: "paid" | "premium" | "locked" | "launch_free";
  priceFcfa: number | null;
}

export interface PricingConfig {
  plans: PlanDef[];
  /** Prix d'une marque complète, à l'unité. */
  projectPriceFcfa: number;
  /** "momo_manual" restreint le choix de moyen de paiement à MTN MoMo, voir views/checkout.ts. */
  paymentProvider: "sandbox" | "kkiapay" | "momo_manual";
  kkiapayPublicKey?: string;
  kkiapaySandbox?: boolean;
  /** Offre de lancement gratuit */
  launchFree?: boolean;
  launchFreeUntil?: string;
}

export interface BillingState {
  plan: PlanCode;
  status: "active" | "expired" | "cancelled";
  startedAt: string | null;
  expiresAt: string | null;
  period: BillingPeriod | null;
}

export interface PaymentSummary {
  id: string;
  kind: "subscription" | "project";
  planCode: PlanCode | null;
  period: BillingPeriod | null;
  projectId: string | null;
  amountFcfa: number;
  status: PaymentStatus;
  method: PaymentMethod | null;
  createdAt: string;
}

/** Réponse de GET /admin/paiements (backend/src/http/admin.routes.ts), réservée à ADMIN_EMAILS :
    un PaymentSummary de plus, avec l'email de la cliente pour recouper avec l'appli MoMo. */
export interface AdminPendingPayment extends PaymentSummary {
  userEmail: string;
  providerRef: string | null;
}

export type FeedbackKind = "bloque" | "bizarre" | "idee" | "aime";

/** Formulaire « Mon avis » (views/feedback.ts), ouvert par-dessus l'écran en cours pour que
    l'appli sache où elle était. */
export interface FeedbackFormState {
  open: boolean;
  kind: FeedbackKind | null;
  message: string;
  step: number | null;
  screenshot: string | null;
  busy: boolean;
  error: string | null;
  sent: boolean;
  /** Saisie du code de mission (lib/missions.ts), avant validation. */
  code: string;
  codeError: string | null;
}

/** Réponse de GET /admin/apercu (backend/src/http/admin.routes.ts). */
export interface AdminOverviewData {
  users: number; verifiedUsers: number; projects: number;
  returnedUsers: number; referredUsers: number;
  spendTodayUsd: number; spendMonthUsd: number; dailyBudgetUsd: number; monthlyBudgetUsd: number;
  feedbackNew: number; feedbackTotal: number; paymentsPending: number;
}

export interface AdminAccount { id: string; email: string; name: string; createdAt: string; emailVerified: boolean; projects: number; mission: string | null; isAdmin: boolean; spentUsd: number }
/** studio garde le nom des anciens studios pour les dépenses passées (studioLabel, lib/palettes.ts). */
export interface AdminCostRow { studio: string | null; projects: number; textUsd: number; imageUsd: number; calls: number }
export interface AdminHealth {
  modes: { ai: string; store: string; images: string; payments: string; email: string };
  budget: { exhausted: boolean; spentTodayUsd: number; dailyBudgetUsd: number; spentMonthUsd: number; monthlyBudgetUsd: number; userBudgetUsd: number; userBudgetSince: string };
  last24h: { textCalls: number; textFailed: number; textRepaired: number; imageCalls: number; imageFailed: number };
  email: { sent: number; failed: number; lastError: string | null; lastErrorAt: string | null };
  version: string | null;
  upSince: string;
}
export interface AdminSettings { feedbackOpen: boolean; aiDailyBudgetUsd: number; aiMonthlyBudgetUsd: number; aiUserBudgetUsd: number; aiUserBudgetSince: string }

/** Réponse de GET /admin/testeuses : son code et les étapes cochées. */
export interface AdminTester { email: string; mission: string | null; done: number[] }

/** Réponse de GET /admin/retours (backend/src/http/admin.routes.ts). */
export interface AdminFeedback {
  id: string;
  userEmail: string;
  kind: FeedbackKind;
  message: string;
  mission: string | null;
  step: number | null;
  view: string;
  projectId: string | null;
  studio: string | null;
  device: string;
  screenshot: string | null;
  status: "nouveau" | "traite";
  createdAt: string;
}

export interface CheckoutFormState {
  kind: "subscription" | "project" | null;
  planCode: "creator" | null;
  period: BillingPeriod | null;
  /** Projet à débloquer (kind "project") et de quoi l'afficher avant la réponse serveur. */
  projectId: string | null;
  projectTitle: string | null;
  method: PaymentMethod | null;
  paymentId: string | null;
  amountFcfa: number | null;
  redirectUrl: string | null;
  instructions: string | null;
  /** "pending" (instructions affichées) vs "processing" (déjà marqué "j'ai payé", en attente
      de confirmation manuelle) : voir views/checkout.ts, mode momo_manual. */
  status: string | null;
  busy: boolean;
  error: string | null;
}

export interface AppState {
  view: string;
  tab: string;
  askOpen: boolean;
  flash: FlashState | null;
  fxBusy: string | null;
  projects: Project[];
  projectsLoaded: boolean;
  projectsLoading: boolean;
  current: string | null;
  user: User | null;
  authNext: string | null;
  authTab: string | undefined | null;
  auth: AuthFormState;
  draft: DraftState;
  /** Page Créer : la rangée ouverte en bas, couleurs ou styles. */
  camTool: "couleurs" | "style";
  /** État de l'écran de génération : quel module est arrivé, en échec, ou encore en attente. */
  genStatus: Record<string, "done" | "failed">;
  /** Vrai dès que le brief est lu par le modèle (événement {type:"project"} du flux),
      avant le premier module : sert de première étape honnête de l'écran de génération. */
  briefReceived: boolean;

  pricingConfig: PricingConfig | null;
  pricingLoading: boolean;
  billing: BillingState | null;
  billingLoading: boolean;
  payments: PaymentSummary[];
  paymentsLoaded: boolean;
  /** Voir views/admin-payments.ts : n'importe qui peut ouvrir #/admin-paiements, seule
      ADMIN_EMAILS y voit vraiment quelque chose, la garde réelle est côté serveur. */
  adminPending: AdminPendingPayment[];
  feedback: FeedbackFormState;
  adminFeedback: AdminFeedback[];
  adminTesters: AdminTester[];
  adminOverview: AdminOverviewData | null;
  adminAccounts: AdminAccount[];
  /** Compte en cours de suppression : l'email doit être retapé. */
  adminDelete: { id: string; email: string; error: string | null } | null;
  adminCosts: { jours: number; rows: AdminCostRow[] } | null;
  adminHealth: AdminHealth | null;
  adminSettings: AdminSettings | null;
  adminFeedbackLoading: boolean;
  adminFeedbackFilter: "nouveau" | "tous";
  adminPendingLoaded: boolean;
  adminPendingLoading: boolean;
  checkout: CheckoutFormState;
  /** Boutique publique ouverte via son lien (#/i/:slug), sans compte : voir views/invite.ts.
      Distincte de Public(), l'aperçu réservé à la créatrice une fois connectée. */
  publicInvite: PublicInvite | null;
  publicInviteSlug: string | null;
  publicInviteError: string | null;
  referral: ReferralState | null;

  /** Écran ouvert via le lien reçu par email (#/reset-password?token=...), sans compte
      chargé : voir views/reset-password.ts et loadResetPassword() dans state.ts. */
  resetPassword: ResetPasswordState;

  /** Zone dangereuse du profil (suppression de compte) : voir views/profile.ts. */
  accountDelete: { password: string; confirming: boolean; busy: boolean; error: string | null };

  /** PWA & Expérience Mobile */
  canInstallPwa?: boolean;
  pwaInstalled?: boolean;
  pwaIosModalOpen?: boolean;

  /** Modal Partage & WhatsApp */
  shareModalProject?: Project | null;

  /** Modal Générateur de Devis & Facture Pro */
  quoteModalOpen?: boolean;
  quoteModalProject?: Project | null;

  /** Onglet actif de la page profil */
  profileTab?: ProfileTab;

  /** Formulaire de changement de mot de passe connecté */
  changePasswordState?: ChangePasswordState;

}

export type ProfileTab = "identite" | "dna" | "preferences" | "securite";

export interface ChangePasswordState {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
  busy: boolean;
  error: string | null;
  success: string | null;
}

export interface ResetPasswordState {
  token: string | null;
  password: string;
  busy: boolean;
  error: string | null;
  done: boolean;
}

/** GET /auth/referral (backend billing/referral.ts) : tout est compté par le serveur. */
export interface ReferralState {
  code: string;
  count: number;
  target: number;
  rewardGrantedAt: string | null;
  rewardExpiresAt: string | null;
}

/** Miroir de backend/src/domain/shop.ts : `cover` arrive en adresse, jamais en URI data. */
export type ShopLook = "classique" | "photo" | "catalogue";
export interface ShopSettings {
  look?: ShopLook;
  notice?: string;
  delivery?: string;
  payment?: string;
  instagram?: string;
  tiktok?: string;
  cover?: string | null;
}

/** Réponse de GET /public/i/:slug (backend/src/http/public.routes.ts) : accessible sans
    compte, volontairement plus étroite qu'un Project complet. */
export interface PublicInvite {
  title: string;
  type?: string;
  palette: PaletteKey;
  /** Slogan et bio écrits pour ses clientes, et ses photos générées. */
  tagline?: string | null;
  bio?: string | null;
  photos?: { brand: string | null; product: string | null; packaging: string | null; social: string | null; logo?: string | null } | null;
  /** Ce qui se lit sur la boutique, jamais le positionnement ni la cible (réflexion interne). */
  strategy?: { promesse?: string } | null;
  visual?: { logo?: string } | null;
  products?: {
    name: string;
    price: number;
    note?: string;
    /** Marquée « Épuisé » : visible, mais on ne peut plus la commander. */
    soldOut?: boolean;
    /** Sa vraie photo, si la créatrice en a envoyé une. */
    photo?: string | null;
  }[];
  shop?: ShopSettings;
  contactPhone?: string | null;
}

export interface TypeDef {
  id: string;
  label: string;
  hint: string;
}
