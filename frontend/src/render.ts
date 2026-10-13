import { STUDIOS } from "./lib/palettes";
import { state, root, setRenderFn } from "./state";
import { Landing } from "./views/landing";
import { Auth } from "./views/auth";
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
import { Terms } from "./views/legal-terms";
import { Privacy } from "./views/legal-privacy";
import { Cookies } from "./views/legal-cookies";
import { Refund } from "./views/legal-refund";
import { ResetPassword } from "./views/reset-password";
import { AdminPayments } from "./views/admin-payments";
import { Inspirations } from "./views/inspirations";
import { Referral } from "./views/referral";
import { Help } from "./views/help";
import { ShareModal } from "./lib/shareHub";
import { PwaIosModal } from "./lib/pwa";
import { ThemePickerModal } from "./lib/theme";
import { QuoteModal } from "./lib/quotePdf";
import { StudioInfoModal } from "./lib/studioInfo";
import { cur } from "./state";
import { NotFound } from "./views/not-found";

/* ---------- RENDER ---------- */
export function render(): void {
  const v = state.view;
  if (state.heroTimer) clearInterval(state.heroTimer);
  const mainHtml =
    v === "landing" ? Landing() : v === "auth" ? Auth() : v === "dashboard" ? Dashboard() : v === "create" ? Create() :
      v === "generating" ? Generating() : v === "projects" ? Projects() : v === "assets" ? Assets() :
        v === "inspirations" ? Inspirations(state.inspirationsFilter) : v === "referral" ? Referral() :
          v === "aide" ? Help() :
            v === "profile" ? Profile() : v === "public" ? Public() : v === "invite" ? Invite() :
              v === "pricing" ? Pricing() : v === "checkout" ? Checkout() :
                v === "checkout-success" ? CheckoutSuccess() : v === "checkout-failure" ? CheckoutFailure() :
                  v === "subscription" ? Subscription() :
                    v === "cgu" ? Terms() : v === "confidentialite" ? Privacy() : v === "cookies" ? Cookies() : v === "remboursement" ? Refund() :
                      v === "reset-password" ? ResetPassword() : v === "admin-paiements" ? AdminPayments() :
                        v === "project" ? Project() : NotFound();

  const overlays = `${state.shareModalProject ? ShareModal(state.shareModalProject) : ""}${PwaIosModal()}${state.themeModalOpen ? ThemePickerModal() : ""}${state.quoteModalOpen && (state.quoteModalProject || cur()) ? QuoteModal(state.quoteModalProject || cur()!) : ""}${StudioInfoModal(state.studioInfoModal)}`;
  root().innerHTML = `${mainHtml}${overlays}`;

  if (v === "landing" && !state.heroLock) state.heroTimer = setInterval(() => {
    const o = STUDIOS.map(x => x.id); state.hero = o[(o.indexOf(state.hero || "event") + 1) % o.length]!; render();
  }, 5200);
}

setRenderFn(render);
