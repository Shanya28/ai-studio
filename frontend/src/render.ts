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

/* ---------- RENDER ---------- */
export function render(): void {
  const v = state.view;
  if (state.heroTimer) clearInterval(state.heroTimer);
  root().innerHTML =
    v === "landing" ? Landing() : v === "auth" ? Auth() : v === "dashboard" ? Dashboard() : v === "create" ? Create() :
      v === "generating" ? Generating() : v === "projects" ? Projects() : v === "assets" ? Assets() :
        v === "profile" ? Profile() : v === "public" ? Public() : v === "invite" ? Invite() :
          v === "pricing" ? Pricing() : v === "checkout" ? Checkout() :
            v === "checkout-success" ? CheckoutSuccess() : v === "checkout-failure" ? CheckoutFailure() :
              v === "subscription" ? Subscription() : Project();
  if (v === "landing" && !state.heroLock) state.heroTimer = setInterval(() => {
    const o = STUDIOS.map(x => x.id); state.hero = o[(o.indexOf(state.hero || "event") + 1) % o.length]!; render();
  }, 5200);
}

setRenderFn(render);
