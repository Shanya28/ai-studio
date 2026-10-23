export type PaletteKey = "rose-argent" | "rose-or" | "sauge" | "bordeaux" | "lavande";
export type StudioId = "event" | "brand" | "beauty" | "tech" | "money";
export type GuestStatus = "Vient" | "Peut-être" | "Ne vient pas";

export interface Palette {
  name: string;
  c: [string, string, string, string, string];
}

export interface GuestEntry {
  name: string;
  status: GuestStatus;
  via: "lien" | "manuel";
  /** Optionnel : saisi par l'organisatrice ou laissé par l'invitée elle-même via le lien
      public. Sert uniquement au rappel programmé (voir reminderScheduledAt). */
  email?: string | null;
  /** Combien de personnes cette réponse représente, elle comprise. Absent : 1. */
  count?: number;
}

/** Miroir du type Project du backend (backend/src/ai/orchestrator.ts).
    modules reste en Record<string, any> : ce sont des sorties de modèle déjà validées
    côté serveur par des schémas Zod, mais dont la forme varie par studio. */
export interface Project {
  id: string;
  /** Envoyé par le serveur (billing/access.ts) : les photos manquantes ne se referont pas avant demain. */
  photosPaused?: "user" | "all" | null;
  /** Vraie photo de chaque produit de la vitrine, par nom normalisé (lib/productPhotos.ts),
      en adresse /img signée (jamais l'URI data). */
  productPhotos?: Record<string, string>;
  studio: StudioId;
  type: string;
  title: string;
  palette: PaletteKey;
  vibe: string;
  currency: "XOF" | "EUR" | "USD";
  guests: number | null;
  budget: number | null;
  date: string | null;
  time: string | null;
  place: string | null;
  link: string | null;
  modules: Record<string, any>;
  failed: string[];
  checked: Record<string, boolean>;
  checkTotal: number;
  progress: number;
  guestList: GuestEntry[];
  /** Rappel par email programmé (Event Studio, module Messages) : voir backend
      email/reminders.ts. reminderSentAt reste null tant que rien n'est parti ; reprogrammer
      (même déjà envoyé) le remet à null pour relancer un envoi à la nouvelle date. */
  reminderScheduledAt: string | null;
  reminderSentAt: string | null;
  notes: BoardNote[];
  /** Choisi par l'utilisatrice au démarrage, jamais déduit par le modèle. */
  styleDNA: string | null;
  /** Catégories choisies à l'étape Focus du wizard Beauty (studio "beauty" uniquement,
      ["peau"] par défaut ailleurs) : voir backend/src/ai/orchestrator.ts, Project.beautyFocus. */
  beautyFocus: string[];
  /** Étape "Ongles" du wizard : forme de ses ongles et envie de nail art dans ses mots.
      Absents sur les anciens projets. Voir backend/src/ai/orchestrator.ts. */
  onglesForme?: string | null;
  onglesEnvie?: string | null;
  /** Photo de sa main (URI data), envoyée en image de référence au modèle d'image pour que le
      nail art soit peint sur ses ongles à elle. Absente sur les anciens projets et hors focus
      "ongles". Voir backend/src/domain/imageInput.ts pour les bornes. */
  onglesPhoto?: string | null;
  /** Carrière Studio (clé « tech ») : type vaut "entretien", "etude-de-cas" ou "candidature", date porte la date de
      l'entretien. Voir backend/src/ai/orchestrator.ts. Absents hors studio "tech". */
  techPoste?: string | null;
  techEntreprise?: string | null;
  techTemps?: string | null;
  /** Capture d'écran de son projet (étude de cas), mêmes bornes que onglesPhoto. */
  techCapture?: string | null;
  /** Cérémonie (mariage, dot, baptême) d'Event Studio, null ou absent pour une fête ordinaire.
      Tout ce qu'elle saisit elle-même : voir backend/src/domain/ceremony.ts. */
  ceremony?: Ceremony | null;
  eventFormatLieu?: string | null;
  /** Contact téléphonique / WhatsApp commercial (Brand Studio) pour les commandes directes */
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

export interface CeremonyTemps { kind: string; date: string | null; time: string | null; }
export interface Cotisation { id: string; name: string; promised: number; given: number; phone?: string | null; }
export interface Ceremony {
  kind: "mariage" | "dot" | "bapteme";
  temps: CeremonyTemps[];
  /** null = estimation du modèle, sinon le chiffre qu'elle a saisi. */
  pagne: { wearers: number | null; piecePrice: number | null };
  cotisations: Cotisation[];
  /** Nom du rôle → personne qui le tient. */
  assignees: Record<string, string>;
  tresorierNom?: string | null;
  tresorierMomo?: string | null;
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
  studio: StudioId | null;
  type: string | null;
  text: string;
  title: string;
  date: string;
  time: string;
  place: string;
  guests: number;
  budget: number;
  palette: PaletteKey;
  vibe: string;
  host: string;
  styleDNA: string | null;
  brandName?: string;
  contactPhone?: string | null;
  city?: string;
  currency?: string;
  aiTone?: string;
  beautySkin?: string;
  beautyHair?: string;
  favoriteStudio?: StudioId | null;
  momoProvider?: string;
  momoNumber?: string;
  avatarIcon?: string;
  avatarPhoto?: string | null;
  /** Réponses explicites de l'onboarding Beauty, miroir des champs du même nom sur Project
      côté backend (backend/src/ai/orchestrator.ts). null = "je ne sais pas" ou "tu décides
      pour moi" (distingués par beautyDelegated), jamais un troisième état dupliqué. */
  peauChoisie: string | null;
  cheveuxType: string | null;
  objectifsChoisis: string[] | null;
  tempsMatin: string | null;
  tempsSoir: string | null;
  tempsCheveux: string | null;
  /** Étape "Ongles" (focus "ongles" seulement) : forme de ses ongles (id de
      NAIL_SHAPE_OPTIONS) et l'envie de nail art dans ses mots, texte libre facultatif. */
  onglesForme: string | null;
  onglesEnvie: string;
  /** Photo de sa main déjà réduite par le navigateur (lib/photoInput.ts), prête à partir en
      override, ou null si elle n'en a pas donné. */
  onglesPhoto: string | null;
  beautyDelegated: string[];
  /** Carrière Studio : poste, entreprise, temps de révision par jour (id de STUDY_TIME_OPTIONS)
      et capture d'écran déjà réduite par le navigateur. La date de l'entretien va dans date. */
  techPoste: string;
  techEntreprise: string;
  techTemps: string | null;
  techCapture: string | null;
  /** Cérémonie : les temps cochés (ids de CEREMONY_TEMPS_OPTIONS). Vide = ceux par défaut. */
  ceremonyTemps: string[];
  ceremonyTresorierNom: string;
  ceremonyTresorierMomo: string;
  eventFormatLieu: string | null;
  /** Catégories choisies à l'étape "Sur quoi veux-tu travailler ?" (sous-ensemble de
      "peau"/"cheveux"/"levres"/"dents"/"corps"/"ongles"/"bien-etre"). Jamais vide
      (["peau"] par défaut) : seuls les modules correspondants sont générés côté serveur. */
  beautyFocus: string[];
  /** Étape courante du wizard Beauty (0 = type+style, 1..6 = Peau/Cheveux/Objectifs/Temps/
      Budget/Style, 7 = récap). Ignoré pour Event/Brand, qui gardent l'écran Create() actuel. */
  beautyStep: number;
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
  budgetCategories: string[];
  shoppingGroups: { group: string; count: number }[];
  foodSections: { name: string; count: number }[];
  scheduleSteps: number;
  messages: string[];
  checklistCount: number;
  activitiesCount: number;
  playlistMoments: string[];
  products: string[];
  packagingItems: number;
  socialDays: string[];
  captionsCount: number;
  launchPhases: string[];
  photos: number;
  temps: string[];
  rolesCount: number;
  pagne: boolean;
}

export interface ProjectAccess {
  unlocked: boolean;
  reason: "free_studio" | "free_allowance" | "paid" | "premium" | "locked" | "launch_free";
  priceFcfa: number | null;
  branding: boolean;
}

export interface PricingConfig {
  plans: PlanDef[];
  /** Prix d'un projet à l'unité par studio, null pour Beauty (toujours gratuit). */
  projectPrices: Record<StudioId, number | null>;
  /** Prix d'une cérémonie (mariage, dot, baptême), jamais offerte. */
  ceremonyPrice: number;
  /** Projets complets offerts sans payer, par studio (Event 1, Brand 0 : aperçu seulement). */
  freeFullProjects: { event: number; brand: number };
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
  users: number; verifiedUsers: number; projects: number; byStudio: Record<string, number>;
  spendTodayUsd: number; spendMonthUsd: number; dailyBudgetUsd: number; monthlyBudgetUsd: number;
  feedbackNew: number; feedbackTotal: number; paymentsPending: number;
}

export interface AdminAccount { id: string; email: string; name: string; createdAt: string; emailVerified: boolean; projects: number; mission: string | null; isAdmin: boolean; spentUsd: number }
export interface AdminCostRow { studio: StudioId | null; projects: number; textUsd: number; imageUsd: number; calls: number }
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
  studio: StudioId | null;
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
  projectStudio: StudioId | null;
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
  hero: StudioId;
  heroLock: boolean;
  heroTimer: ReturnType<typeof setInterval> | null;
  studioInfoModal: StudioId | null;
  projectChecklistExpanded: boolean;
  askOpen: boolean;
  flash: FlashState | null;
  fxBusy: string | null;
  projects: Project[];
  projectsLoaded: boolean;
  projectsLoading: boolean;
  current: string | null;
  rsvpDone: boolean;
  user: User | null;
  authNext: string | null;
  authTab: string | undefined | null;
  auth: AuthFormState;
  draft: DraftState;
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
  /** Invitation publique ouverte via une vraie URL (#/i/:slug), sans compte : voir
      views/invite.ts. Distinct de rsvpDone/Public(), l'aperçu réservé à la propriétaire
      du projet une fois connectée. */
  publicInvite: PublicInvite | null;
  publicInviteSlug: string | null;
  publicInviteError: string | null;
  publicRsvpDone: boolean;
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

  /** Filtre vitrine Inspirations */
  inspirationsFilter?: string;

  /** Modal Sélecteur de Thème */
  themeModalOpen?: boolean;

  /** Modal Générateur de Devis & Facture Pro */
  quoteModalOpen?: boolean;
  quoteModalProject?: Project | null;

  /** Onglet actif de la page profil */
  profileTab?: ProfileTab;

  /** Formulaire de changement de mot de passe connecté */
  changePasswordState?: ChangePasswordState;

  /** Centre d'aide : recherche, filtre de catégorie et ID de question dépliée */
  helpSearch?: string;
  helpCategory?: string;
  openFaqId?: string | null;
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

/** Réponse de GET /public/i/:slug (backend/src/http/public.routes.ts) : accessible sans
    compte, volontairement plus étroite qu'un Project complet. */
/** GET /auth/referral (backend billing/referral.ts) : tout est compté par le serveur. */
export interface ReferralState {
  code: string;
  count: number;
  target: number;
  rewardGrantedAt: string | null;
  rewardExpiresAt: string | null;
}

export interface PublicInvite {
  title: string;
  studio?: StudioId;
  type?: string;
  date: string | null;
  time: string | null;
  place: string | null;
  palette: PaletteKey;
  invitation: Record<string, string> | null;
  /** Photo de fond de la carte (modules.images.invitation) ou photo de la marque. */
  photo: string | null;
  /** Mention « Créé avec Wura » en bas de page (projet gratuit). */
  branding: boolean;
  /** Invitation aux invitées de créer leur fête, tant que l'organisatrice n'a rien payé
      (indépendant de branding, éteint pendant le lancement). */
  promo?: boolean;
  /** Code de parrainage de l'organisatrice (avec promo) : une invitée qui s'inscrit depuis la
      page compte comme sa filleule. */
  ref?: string | null;
  theme: { name: string; dress: string } | null;
  host: string | null;
  responded: number;
  /** Vitrine d'une marque : slogan et bio écrits pour ses clientes, et ses photos générées. */
  tagline?: string | null;
  bio?: string | null;
  photos?: { brand: string | null; product: string | null; packaging: string | null; social: string | null } | null;
  /** Brand Link-in-Bio */
  strategy?: {
    positionnement?: string;
    cible?: string;
    promesse?: string;
    differenciation?: string;
    valeurs?: string[];
    personnalite?: string[];
  } | null;
  visual?: {
    logo?: string;
    typo?: string[];
    direction?: string;
  } | null;
  products?: {
    name: string;
    price: number;
    note?: string;
    /** Sa vraie photo, si la créatrice en a envoyé une. */
    photo?: string | null;
  }[];
  contactPhone?: string | null;
  vibe?: string;
  /** Emblème dessiné à la main pour la boutique d'exemple de l'accueil seulement. */
  logoUrl?: string;
}

/** Vue reconstituée pour dessiner la carte d'invitation : mélange de texte généré par le
    modèle (line1, line5, template) et de champs calculés côté projet (titre, date, lieu). */
export interface InvitationView {
  template: string;
  line1: string;
  line2: string;
  line3: string;
  line4: string;
  line5: string;
  rsvp: string;
  bg: string;
  ink: string;
  accent: string;
  palette: string[];
}

export interface TypeDef {
  id: string;
  label: string;
  hint: string;
}

export interface StudioDef {
  id: StudioId;
  name: string;
  desc: string;
}

/** Miroir de la forme résolue côté serveur (backend/src/domain/beautyCatalog.ts,
    beautyAdvice.ts) : contrairement au reste de Project.modules, cette forme est stable
    et prévisible (le modèle choisit des id réels, le serveur les résout), ce qui justifie
    des types dédiés plutôt que le Record<string, any> général de modules. */
export type BeautyOrigin = "cotonou" | "internationale";
export interface BeautyCatalogItemView {
  id: string;
  brand: string;
  product: string;
  category: string;
  origin: BeautyOrigin;
  whereToFind: string;
  priceMinFcfa: number;
  priceMaxFcfa: number;
  tags: string[];
  url?: string;
}
export interface BeautyAdviceView {
  id: string;
  text: string;
  source: { name: string; url: string; credential: string };
  topic: string;
  videoUrl?: string;
}
export interface BeautyShoppingView {
  groups: { group: string; items: BeautyCatalogItemView[] }[];
  total: number;
}
export interface BeautyRoutineStepView { step: string; why: string; advices: BeautyAdviceView[]; }
export interface BeautyRoutineView { matin: BeautyRoutineStepView[]; soir: BeautyRoutineStepView[]; }
export interface BeautyGetReadyView { groups: { group: string; items: string[]; advices: BeautyAdviceView[] }[]; }
export interface BeautyHairCareView { daily: BeautyRoutineStepView[]; weekly: BeautyRoutineStepView[]; washDay: BeautyRoutineStepView[]; }
export interface BeautyLipsCareView { daily: BeautyRoutineStepView[]; weekly: BeautyRoutineStepView[]; }
export interface BeautyOralCareView { matin: BeautyRoutineStepView[]; soir: BeautyRoutineStepView[]; }
export interface BeautyBodyStepView { step: string; why: string; advices: BeautyAdviceView[]; product: BeautyCatalogItemView | null; }
export interface BeautyBodyCareView { daily: BeautyBodyStepView[]; weekly: BeautyBodyStepView[]; }
export interface BeautySelfCareView { rituals: BeautyRoutineStepView[]; }
export interface BeautyPlanTask { category: string; label: string; minutes: number; }
export interface BeautyDayPlan { day: string; tasks: BeautyPlanTask[]; }
export interface BeautyEveryDayView { matin: BeautyPlanTask[]; soir: BeautyPlanTask[]; }

/* ---------- Modules Money Studio ---------- */
export interface MoneyPosteView {
  categorie: "besoins" | "envies" | "epargne";
  label: string;
  montant: number;
  part: number;
  conseil: string;
}

export interface MoneyEnveloppeView {
  nom: string;
  canal: string;
  plafondMensuel: number;
  frequence: string;
}

export interface MoneyBudgetView {
  revenuEstime: number;
  partBesoins: number;
  partEnvies: number;
  partEpargne: number;
  postes: MoneyPosteView[];
  enveloppes: MoneyEnveloppeView[];
  conseilsOptimisation: string[];
}

export interface MoneyPosteCoutView {
  element: string;
  montant: number;
  type: "variable" | "fixe";
}

export interface MoneyBusinessView {
  activite: string;
  produitOuPrestation: string;
  coutRevientUnitaire: number;
  prixVenteConseille: number;
  margeUnitaireFcfa: number;
  tauxMargePourcent: number;
  chargesFixesEstimees: number;
  pointMortUnitesParMois: number;
  chiffreAffairesSeuil: number;
  postesDeCouts: MoneyPosteCoutView[];
  leviersRentabilite: string[];
}

export interface MoneyChallengeStepView {
  etape: string;
  montantPeriode: number;
  totalCumule: number;
  victoire: string;
}

export interface MoneySavingsView {
  objectif: string;
  montantCible: number;
  dureeMois: number;
  effortMensuel: number;
  coussinSecuriteConseille: number;
  challenge: MoneyChallengeStepView[];
  reglesAntiDepenses: string[];
}
