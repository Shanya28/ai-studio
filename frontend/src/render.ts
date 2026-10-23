import { STUDIOS } from "./lib/palettes";
import { state, root, setRenderFn, renderFn, toast, loadAdminOverview } from "./state";
import { Landing } from "./views/landing";
import { Auth, submitGoogle } from "./views/auth";
import { loadGoogleConfig, mountGoogleButton, googleClientId } from "./lib/googleSignIn";
import { Dashboard } from "./views/dashboard";
import { Create } from "./views/create";
import { Generating } from "./views/generating";
import { Projects } from "./views/projects";
import { Assets } from "./views/assets";
import { Profile } from "./views/profile";
import { Public } from "./views/public";
import { Invite } from "./views/invite";
import { Project } from "./views/project";
import { Pricing } from "./views/pricing";
import { Checkout } from "./views/checkout";
import { CheckoutSuccess, CheckoutFailure } from "./views/checkout-result";
import { Subscription } from "./views/subscription";
import { ResetPassword } from "./views/reset-password";
import { Inspirations } from "./views/inspirations";
import { Referral } from "./views/referral";
import { ShareModal } from "./lib/shareHub";
import { PwaIosModal } from "./lib/pwa";
import { ThemePickerModal } from "./lib/theme";
import { QuoteModal } from "./lib/quotePdf";
import { StudioInfoModal } from "./lib/studioInfo";
import { cur } from "./state";
import { NotFound } from "./views/not-found";
import { FeedbackFab, FeedbackModal } from "./views/feedback";

/* Pages rarement ouvertes (aide, pages légales, admin) : chargées à la demande plutôt que dans
   le fichier principal que chaque visiteuse télécharge, invitées comprises. Le premier rendu
   affiche une attente, le module arrivé déclenche un nouveau rendu. */
const lazyViews = new Map<string, () => string>();
const lazyLoading = new Set<string>();
function lazyView(name: string, load: () => Promise<() => string>): string {
  const view = lazyViews.get(name);
  if (view) return view();
  if (!lazyLoading.has(name)) {
    lazyLoading.add(name);
    load().then((fn) => { lazyViews.set(name, fn); renderFn(); })
      .catch(() => { lazyLoading.delete(name); toast("Connexion impossible. Vérifie ta connexion internet et réessaie."); });
  }
  return `<div class="lazy-wait" style="min-height:60vh;display:grid;place-items:center;color:var(--gris)">Chargement…</div>`;
}

/* Le compte admin a son propre espace (views/admin-shell.ts) : les écrans de l'appli des
   clientes le renvoient à l'aperçu de gestion. Pour une autre, les pages de gestion n'existent
   pas (le serveur refuse de toute façon). Pages légales, aide et invitations restent ouvertes. */
const ADMIN_VIEWS = new Set(["admin", "admin-retours", "admin-missions", "admin-comptes", "admin-service", "admin-paiements"]);
const CLIENT_VIEWS = new Set(["landing", "dashboard", "create", "generating", "projects", "assets", "inspirations", "referral", "profile", "project", "pricing", "checkout", "checkout-success", "checkout-failure", "subscription"]);

/* ---------- RENDER ---------- */
export function render(): void {
  if (state.user?.isAdmin && CLIENT_VIEWS.has(state.view)) {
    state.view = "admin";
    history.replaceState(null, "", "#/admin");
    loadAdminOverview();
  }
  const v = state.view;
  const notAdmin = ADMIN_VIEWS.has(v) && !!state.user && !state.user.isAdmin;
  if (state.heroTimer) clearInterval(state.heroTimer);
  const mainHtml = notAdmin ? NotFound() :
    v === "landing" ? Landing() : v === "auth" ? Auth() : v === "dashboard" ? Dashboard() : v === "create" ? Create() :
      v === "generating" ? Generating() : v === "projects" ? Projects() : v === "assets" ? Assets() :
        v === "inspirations" ? Inspirations(state.inspirationsFilter) : v === "referral" ? Referral() :
          v === "aide" ? lazyView("aide", () => import("./views/help").then((m) => m.Help)) :
            v === "profile" ? Profile() : v === "public" ? Public() : v === "invite" ? Invite() :
              v === "pricing" ? Pricing() : v === "checkout" ? Checkout() :
                v === "checkout-success" ? CheckoutSuccess() : v === "checkout-failure" ? CheckoutFailure() :
                  v === "subscription" ? Subscription() :
                    v === "cgu" ? lazyView("cgu", () => import("./views/legal-terms").then((m) => m.Terms)) : v === "confidentialite" ? lazyView("confidentialite", () => import("./views/legal-privacy").then((m) => m.Privacy)) : v === "cookies" ? lazyView("cookies", () => import("./views/legal-cookies").then((m) => m.Cookies)) : v === "remboursement" ? lazyView("remboursement", () => import("./views/legal-refund").then((m) => m.Refund)) :
                      v === "reset-password" ? ResetPassword() : v === "admin-paiements" ? lazyView("admin-paiements", () => import("./views/admin-payments").then((m) => m.AdminPayments)) :
                        v === "admin-retours" ? lazyView("admin-retours", () => import("./views/admin-feedback").then((m) => m.AdminFeedback)) :
                        v === "admin-missions" ? lazyView("admin-missions", () => import("./views/admin-feedback").then((m) => m.AdminMissions)) :
                        v === "admin-comptes" ? lazyView("admin-comptes", () => import("./views/admin-manage").then((m) => m.AdminAccounts)) :
                        v === "admin-service" ? lazyView("admin-service", () => import("./views/admin-manage").then((m) => m.AdminService)) :
                        v === "admin" ? lazyView("admin", () => import("./views/admin-overview").then((m) => m.AdminOverview)) :
                        v === "project" ? Project() : NotFound();

  const overlays = `${state.shareModalProject ? ShareModal(state.shareModalProject) : ""}${PwaIosModal()}${state.themeModalOpen ? ThemePickerModal() : ""}${state.quoteModalOpen && (state.quoteModalProject || cur()) ? QuoteModal(state.quoteModalProject || cur()!) : ""}${StudioInfoModal(state.studioInfoModal)}${FeedbackFab()}${FeedbackModal()}`;
  const kept = v === lastView ? keepPlace() : null;
  root().innerHTML = `${mainHtml}${overlays}`;
  lastView = v;
  if (kept) kept();
  if (v === "auth") {
    // Premier passage : on demande au serveur si la connexion Google existe, puis on redessine.
    loadGoogleConfig().then(() => { if (state.view === "auth" && !document.getElementById("au-google") && googleClientId()) renderFn(); mountGoogleButton(submitGoogle); });
  }
}

/* Tout l'écran est reconstruit à chaque rendu (innerHTML) : sans ça, cocher une case ou
   enregistrer un champ ramenait les listes défilantes en haut et retirait le curseur du champ
   en cours de saisie. Sur la même vue, on note où l'on était, puis on y revient. Un changement
   de vue repart en haut (go(), state.ts). */
let lastView: string | null = null;

/** Un élément se retrouve d'un rendu à l'autre par son id, ou ses attributs data-* (beaucoup de
    champs n'ont pas d'id : data-field, data-inv, data-check...). */
function selectorOf(el: Element): string | null {
  if (el.id) return `#${CSS.escape(el.id)}`;
  const attrs = [...el.attributes].filter((a) => a.name.startsWith("data-"));
  return attrs.length ? el.tagName.toLowerCase() + attrs.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join("") : null;
}

function keepPlace(): () => void {
  const y = window.scrollY;
  const scrolled = [...root().querySelectorAll("*")]
    .filter((el) => el.scrollTop > 0 || el.scrollLeft > 0)
    .map((el) => ({ sel: selectorOf(el), top: el.scrollTop, left: el.scrollLeft }))
    .filter((x): x is { sel: string; top: number; left: number } => !!x.sel);
  const active = document.activeElement;
  const focusSel = active && active !== document.body && root().contains(active) ? selectorOf(active) : null;
  const caret = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
    ? (() => { try { return [active.selectionStart, active.selectionEnd] as const; } catch { return null; } })()
    : null;
  return () => {
    for (const { sel, top, left } of scrolled) {
      const el = root().querySelector(sel);
      if (el) { el.scrollTop = top; el.scrollLeft = left; }
    }
    if (focusSel) {
      const el = root().querySelector(focusSel) as HTMLElement | null;
      el?.focus({ preventScroll: true });
      if (caret && caret[0] != null && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        try { el.setSelectionRange(caret[0], caret[1]); } catch { /* type sans sélection (date, nombre) */ }
      }
    }
    window.scrollTo(0, y);
  };
}

setRenderFn(render);
