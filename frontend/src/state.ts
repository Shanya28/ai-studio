import type { AppState, Project, User, PricingConfig, BillingState, PaymentSummary, PublicInvite, AdminPendingPayment, AdminFeedback, AdminTester, AdminOverviewData, AdminAccount, AdminCostRow, AdminHealth, AdminSettings, ReferralState } from "./types";
import { api, authToken, setAuthToken, userFriendlyMessage } from "./lib/api";
import { PALETTES, typeLabel } from "./lib/palettes";

const PROTECTED = new Set(["dashboard", "projects", "assets", "profile", "project", "generating", "checkout", "subscription", "admin", "admin-paiements", "admin-retours", "admin-missions", "admin-comptes", "admin-service", "referral"]);

export const state: AppState = {
  view: "landing", tab: "identite", askOpen: false, flash: null, fxBusy: null,
  projects: [], projectsLoaded: false, projectsLoading: false, current: null, user: null, authNext: null, authTab: null,
  auth: { mode: "login", email: "", password: "", name: "", verificationCode: "", verificationSent: false, legalAccepted: false, forgotSent: false, error: null, busy: false },
  genStatus: {}, briefReceived: false,
  camTool: "couleurs",
  draft: { text: "", title: "", palette: "rose-or", vibe: "Élégant", host: "", styleDNA: null },
  pricingConfig: null, pricingLoading: false,
  billing: null, billingLoading: false,
  payments: [], paymentsLoaded: false,
  adminPending: [], adminPendingLoaded: false, adminPendingLoading: false,
  feedback: { open: false, kind: null, message: "", step: null, screenshot: null, busy: false, error: null, sent: false, code: "", codeError: null },
  adminFeedback: [], adminTesters: [], adminOverview: null, adminAccounts: [], adminDelete: null, adminCosts: null, adminHealth: null, adminSettings: null, adminFeedbackLoading: false, adminFeedbackFilter: "nouveau",
  checkout: {
    kind: null, planCode: null, period: "monthly", projectId: null, projectTitle: null, method: null,
    paymentId: null, amountFcfa: null, redirectUrl: null, instructions: null, status: null, busy: false, error: null,
  },
  publicInvite: null, publicInviteSlug: null, publicInviteError: null, referral: null,
  resetPassword: { token: null, password: "", busy: false, error: null, done: false },
  accountDelete: { password: "", confirming: false, busy: false, error: null },
  canInstallPwa: false,
  pwaInstalled: false,
  pwaIosModalOpen: false,
  shareModalProject: null,
  quoteModalOpen: false,
  quoteModalProject: null,
  profileTab: "identite",
  changePasswordState: {
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
    busy: false,
    error: null,
    success: null,
  },
};

export const $ = (s: string): HTMLElement | null => document.querySelector(s);
export const root = (): HTMLElement => document.getElementById("root")!;
export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
export const cur = (): Project | undefined => state.projects.find(x => x.id === state.current);

/** Les préférences d'un compte peuvent garder des réglages d'anciens studios : seuls les champs
    ci-dessous sont lus, le reste est ignoré. */
export function resetDraft(): void {
  const prefs = (state.user?.prefs ?? {}) as Record<string, any>;
  state.draft = {
    text: "", title: "",
    palette: prefs.palette in PALETTES ? prefs.palette : "rose-or", vibe: prefs.vibe ?? "Élégant",
    host: prefs.host ?? state.user?.name ?? "", styleDNA: prefs.styleDNA ?? null, contactPhone: prefs.contactPhone ?? null,
    avatarIcon: prefs.avatarIcon ?? "sparkle", avatarPhoto: prefs.avatarPhoto ?? null,
  };
}

/** Après une connexion : relit les préférences du compte sans effacer l'idée déjà tapée. */
export function applyPrefs(): void {
  const { text, title } = state.draft;
  resetDraft();
  state.draft.text = text; state.draft.title = title;
}

/** "il y a 2h", "hier", ou une date : jamais une horloge qui tourne, un texte recalculé
    à chaque rendu à partir d'une vraie date, pour rester honnête sur ce qui a changé. */
export function relativeTime(iso: string): string {
  if (!iso) return "Récemment";
  const date = new Date(iso);
  const time = date.getTime();
  if (isNaN(time)) return "Récemment";
  const diffMs = Date.now() - time;
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "hier";
  if (d < 7) return `il y a ${d}j`;
  return date.toLocaleDateString("fr-FR");
}

/** Squelette de chargement pour une liste de projets, plutôt qu'une page vide ou un
    simple "Chargement…" : donne une idée de la forme du contenu qui arrive. */
export const skelRows = (n = 3): string =>
  Array.from({ length: n }, () => `<div class="skel-row"><div class="skel-circle"></div>
    <div><div class="skel-bar w1"></div><div class="skel-bar w2"></div></div>
    <div class="skel-pct"></div></div>`).join("");

export function toast(m: unknown): void {
  const t = $("#toast"); if (!t) return;
  t.textContent = userFriendlyMessage(m); t.classList.add("on");
  clearTimeout((t as any)._h);
  (t as any)._h = setTimeout(() => t.classList.remove("on"), 2800);
}

/** Rompt le cycle d'imports entre state.ts et render.ts : render.ts assigne cette
    référence après avoir défini render(), tout le reste appelle renderFn() (binding vivant ESM). */
export let renderFn: () => void = () => {};
export function setRenderFn(fn: () => void): void { renderFn = fn; }

/** Ancre de l'URL correspondant à une vue, pour que le bouton "précédent" du navigateur
    fonctionne (voir go()/popstate ci-dessous) et qu'un lien de boutique (#/i/:slug) soit
    une vraie adresse partageable. Hash-routing partout, sauf la boutique publique, qui a un vrai
    chemin (/b/:slug) : ce qui suit un # n'est jamais envoyé au serveur, et l'aperçu WhatsApp
    montrait Wura au lieu de la marque (frontend/vercel.json, backend previewRoutes). */
const SHOP_PATH = /^\/b\/([A-Za-z0-9-]{1,80})\/?$/;
function urlFor(v: string, tab: string): string {
  // Sans ce cas, syncInitialHash() (plus bas) perdrait le slug dès le chargement : un
  // rechargement resterait bloqué sur "Chargement…", rien ne redéclenchant loadPublicInvite().
  if (v === "invite" && state.publicInviteSlug) return `/b/${state.publicInviteSlug}`;
  const base = SHOP_PATH.test(location.pathname) ? "/" : location.pathname + location.search;
  return v === "project" && state.current ? `${base}#/project/${state.current}/${tab}` : `${base}#/${v}`;
}
const here = (): string => location.pathname + location.search + location.hash;

/** À appeler une fois au chargement, après avoir fixé state.view (restoreFromHash() ou la
    valeur par défaut) : remplace l'entrée d'historique initiale par un hash qui correspond
    vraiment à l'état affiché. Sans ça, un chargement sur "/" (aucun hash) laissait la toute
    première entrée sans hash ; restoreFromHash() ne la reconnaît pas au popstate, donc "précédent"
    ne faisait rien sur cette entrée puis quittait carrément le site au clic suivant. */
export function syncInitialHash(): void {
  const u = urlFor(state.view, state.tab);
  if (here() !== u) history.replaceState(null, "", u);
}

/** L'écran Créer a été réuni à l'Accueil le 29 décembre 2026 (les deux posaient la même
    question) : son ancienne adresse, #/create, y mène encore. */
const realView = (v: string): string => (v === "create" ? "dashboard" : v);

export function go(to: string, tab?: string): void {
  const v = realView(to);
  if (PROTECTED.has(v) && !authToken()) {
    state.authNext = v; state.authTab = tab ?? null; state.view = "auth";
    window.scrollTo(0, 0); return renderFn();
  }
  state.view = v; if (tab) state.tab = tab;
  window.scrollTo(0, 0);
  const u = urlFor(v, state.tab);
  if (here() !== u) history.pushState(null, "", u);
  renderFn();
  if (["dashboard", "projects", "assets"].includes(v)) loadProjects();
  if (v === "pricing") loadPricingConfig();
  if (v === "subscription") { loadBillingState(); loadPayments(); }
  if (v === "admin-paiements") loadAdminPending();
  if (v === "admin-retours" || v === "admin-missions") loadAdminFeedback();
  if (v === "admin") loadAdminOverview();
  if (v === "admin-comptes") loadAdminAccounts();
  if (v === "admin-service") loadAdminService();
  if (v === "referral") loadReferral();
}

/** Reconstruit l'état depuis le hash courant (chargement initial et retour/avance
    navigateur, voir main.ts) : jamais appelé depuis go() lui-même, qui vient de pousser ce
    même hash, pour ne pas se re-déclencher en boucle. */
export function restoreFromHash(): boolean {
  const h = location.hash;
  const shop = h ? null : SHOP_PATH.exec(location.pathname);
  if (shop) { loadPublicInvite(shop[1]!); return true; }
  // #/reset-password et #/i/:slug gérés ici et pas seulement dans main.ts : sinon cliquer sur
  // l'un de ces liens pendant que l'appli tourne déjà dans cet onglet ne change que le hash
  // (navigation dans le document, pas un vrai rechargement) et popstate ne le reconnaît pas
  // (constaté en testant : le lien copié depuis "Voir la page" ouvrait la page
  // d'accueil au lieu de la page partagée quand l'appli était déjà chargée dans l'onglet cible).
  let m = h.match(/^#\/reset-password\?token=([^&]+)$/);
  if (m) { openResetPassword(m[1]!); return true; }
  let vm = h.match(/^#\/verify-email\?(.*)$/);
  if (vm) {
    const params = new URLSearchParams(vm[1]);
    const token = params.get("token");
    const email = params.get("email");
    if (token) {
      handleEmailTokenVerification(email || "", token);
      return true;
    }
  }
  m = h.match(/^#\/i\/([^/]+)$/);
  if (m) { loadPublicInvite(m[1]!); return true; }
  m = h.match(/^#\/project\/([^/]+)\/([^/]+)$/);
  if (m) {
    if (!authToken()) { state.authNext = "project"; state.authTab = m[2]!; state.view = "auth"; return true; }
    state.current = m[1]!; state.view = "project"; state.tab = m[2]!;
    if (!state.projectsLoaded) loadProjects();
    return true;
  }
  m = h.match(/^#\/([a-z-]+)$/);
  if (m) {
    const v = realView(m[1]!);
    if (PROTECTED.has(v) && !authToken()) { state.authNext = v; state.view = "auth"; return true; }
    state.view = v;
    // Mêmes chargements que go() : sinon un chargement direct sur #/pricing (lien partagé,
    // rechargement de page, retour navigateur) affiche une page sans données, jamais rattrapée
    // puisque rien d'autre ne les redemande (constaté en testant #/pricing après rechargement).
    if (["dashboard", "projects", "assets"].includes(v) && !state.projectsLoaded) loadProjects();
    if (v === "pricing") loadPricingConfig();
    if (v === "subscription") { loadBillingState(); loadPayments(); }
    if (v === "admin-paiements") loadAdminPending();
    if (v === "admin-retours" || v === "admin-missions") loadAdminFeedback();
    if (v === "admin") loadAdminOverview();
    if (v === "admin-comptes") loadAdminAccounts();
    if (v === "admin-service") loadAdminService();
    if (v === "referral") loadReferral();
    return true;
  }
  return false;
}

export async function loadPublicInvite(slug: string): Promise<void> {
  state.view = "invite"; state.publicInviteSlug = slug; renderFn();
  try { state.publicInvite = await api<PublicInvite>(`/public/i/${slug}`); }
  catch { state.publicInviteError = "Cette boutique n'existe pas ou n'est plus en ligne."; }
  renderFn();
}

/** Rien à charger ici (contrairement à loadPublicInvite) : le jeton lui-même n'est vérifié
    qu'à la soumission, POST /auth/reset-password (voir views/reset-password.ts). */
export function openResetPassword(token: string): void {
  state.view = "reset-password";
  state.resetPassword = { token, password: "", busy: false, error: null, done: false };
}

export async function handleEmailTokenVerification(email: string, token: string): Promise<void> {
  state.view = "auth";
  state.auth.mode = "verify";
  state.auth.email = email;
  state.auth.busy = true;
  state.auth.error = null;
  renderFn();
  try {
    const res = await api<{ token: string; user: any }>("/auth/verify-email", {
      method: "POST",
      body: { email: email || undefined, token },
    });
    setAuthToken(res.token);
    state.user = res.user;
    try { state.user = { ...state.user, ...(await api<User>("/auth/me")) }; } catch {}
    applyPrefs();
    state.auth.busy = false;
    toast("Adresse email confirmée ! Bienvenue chez Wura !");
    go("dashboard");
  } catch (err: any) {
    state.auth.busy = false;
    state.auth.error = err.message || "Lien de confirmation expiré ou invalide.";
    renderFn();
  }
}

export const progress = (p: Project): number => p.progress;
/** « Bijoux · 6 pièces · slogan », sous le nom d'une marque. */
export function subtitleOf(p: Project): string {
  const n = p.modules?.products?.products?.length ?? 0, tag = p.modules?.names?.taglines?.[0];
  return `${typeLabel(p.type)} · ${n} pièce${n > 1 ? "s" : ""}${tag ? ` · ${tag}` : ""}`;
}

export function replaceProject(project: Project): Project {
  const i = state.projects.findIndex(x => x.id === project.id);
  if (i >= 0) state.projects[i] = project; else state.projects.unshift(project);
  return project;
}
export async function refreshProject(id: string): Promise<Project> {
  return replaceProject(await api<Project>(`/projects/${id}`));
}
export async function removeProject(id: string): Promise<boolean> {
  try {
    await api(`/projects/${id}`, { method: "DELETE" });
    state.projects = state.projects.filter(p => p.id !== id);
    if (state.current === id) {
      state.current = null;
      go("projects");
    } else {
      renderFn();
    }
    return true;
  } catch (err: any) {
    toast(err.message || "Impossible de supprimer ce projet.");
    return false;
  }
}
export async function loadReferral(): Promise<void> {
  if (!authToken()) return;
  try { state.referral = await api<ReferralState>("/auth/referral"); renderFn(); }
  catch (err: any) { toast(err.message); }
}

/** Adresse de l'appli dans tout lien partagé (parrainage, boutique). VITE_PUBLIC_URL
    (https://wurastudio.app) si posée au build, sinon l'adresse où tourne l'appli : en aperçu local,
    localhost, ce qui est juste puisque le projet et le code n'existent que dans ce serveur-là. */
export const appBase = (): string =>
  (import.meta.env?.VITE_PUBLIC_URL || `${location.origin}${SHOP_PATH.test(location.pathname) ? "/" : location.pathname}`).replace(/\/*$/, "/");
/** Lien vers un écran de l'appli (`#/landing`). */
export const appLink = (hash: string): string => `${appBase()}${hash}`;
/** Boutique publique d'un projet ; "" tant qu'il n'a pas de lien, jamais `/b/` tout
    court. Les anciens liens (`#/i/...`) marchent toujours. */
export const publicLink = (p: { link?: string | null }): string => {
  const slug = (p.link || "").replace(/^i\//, "");
  return slug ? `${appBase()}b/${slug}` : "";
};

/** Lien de parrainage d'un code : vers l'accueil, que main.ts lit (?ref=) pour l'inscription. */
export const referralLink = (code: string): string => `${appBase()}?ref=${encodeURIComponent(code)}#/landing`;

export async function loadProjects(): Promise<void> {
  if (!authToken()) return;
  state.projectsLoading = true;
  try {
    const summaries = await api<{ id: string }[]>("/projects");
    const full = await Promise.all(summaries.map(s => api<Project>(`/projects/${s.id}`)));
    state.projects = full; state.projectsLoaded = true;
  } catch (err: any) { toast(err.message); }
  state.projectsLoading = false;
  // Elle est en train d'écrire son idée : redessiner la page fermerait le clavier de l'iPhone.
  if (state.view === "dashboard" && document.activeElement?.id === "mir-input") return;
  renderFn();
}

/** Public : la section Tarifs doit s'afficher même déconnectée. Chargé une seule fois. */
/** Peut être appelé pendant le rendu : après un échec, on attend
    30 secondes avant de réessayer, sinon chaque rendu relancerait la requête et le message. */
let pricingFailedAt = 0;
export async function loadPricingConfig(): Promise<void> {
  if (state.pricingConfig || state.pricingLoading || Date.now() - pricingFailedAt < 30_000) return;
  state.pricingLoading = true; renderFn();
  try { state.pricingConfig = await api<PricingConfig>("/billing/config"); }
  catch (err: any) { pricingFailedAt = Date.now(); toast(err.message); }
  state.pricingLoading = false; renderFn();
}

export async function loadBillingState(): Promise<void> {
  if (!authToken()) return;
  state.billingLoading = true; renderFn();
  try { state.billing = await api<BillingState>("/billing/me"); }
  catch (err: any) { toast(err.message); }
  state.billingLoading = false; renderFn();
}

export async function loadPayments(): Promise<void> {
  if (!authToken()) return;
  try { state.payments = await api<PaymentSummary[]>("/billing/payments"); state.paymentsLoaded = true; renderFn(); }
  catch (err: any) { toast(err.message); }
}

/** 403 pour qui n'est pas dans ADMIN_EMAILS : géré comme une liste simplement vide plutôt
    qu'une page d'erreur, l'essentiel de la garde étant déjà côté serveur. */
export async function loadAdminPending(): Promise<void> {
  if (!authToken()) return;
  state.adminPendingLoading = true; renderFn();
  try { state.adminPending = await api<AdminPendingPayment[]>("/admin/paiements"); state.adminPendingLoaded = true; }
  catch (err: any) { toast(err.message); }
  state.adminPendingLoading = false; renderFn();
}

export async function loadAdminAccounts(): Promise<void> {
  if (!authToken()) return;
  try { state.adminAccounts = await api<AdminAccount[]>("/admin/comptes"); }
  catch (err: any) { toast(err.message); }
  renderFn();
}

/** Santé, coûts sur la période choisie et réglages : la page Service les montre ensemble. */
export async function loadAdminService(jours = state.adminCosts?.jours ?? 30): Promise<void> {
  if (!authToken()) return;
  try {
    [state.adminHealth, state.adminCosts, state.adminSettings] = await Promise.all([
      api<AdminHealth>("/admin/sante"), api<{ jours: number; rows: AdminCostRow[] }>(`/admin/couts?jours=${jours}`), api<AdminSettings>("/admin/reglages"),
    ]);
  } catch (err: any) { toast(err.message); }
  renderFn();
}

export async function loadAdminOverview(): Promise<void> {
  if (!authToken()) return;
  try {
    [state.adminOverview, state.adminTesters] = await Promise.all([api<AdminOverviewData>("/admin/apercu"), api<AdminTester[]>("/admin/testeuses")]);
  } catch (err: any) { toast(err.message); }
  renderFn();
}

/** Même garde que loadAdminPending : 403 hors ADMIN_EMAILS, affiché comme une liste vide. */
export async function loadAdminFeedback(): Promise<void> {
  if (!authToken()) return;
  state.adminFeedbackLoading = true; renderFn();
  try {
    [state.adminFeedback, state.adminTesters] = await Promise.all([api<AdminFeedback[]>("/admin/retours"), api<AdminTester[]>("/admin/testeuses")]);
  }
  catch (err: any) { toast(err.message); }
  state.adminFeedbackLoading = false; renderFn();
}
