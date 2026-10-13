import "./fonts.css";
import "./styles.css";
import { api, authToken, setAuthToken } from "./lib/api";
import type { User } from "./types";
import { state, restoreFromHash, syncInitialHash, renderFn } from "./state";
import { render } from "./render";
import { initPwa } from "./lib/pwa";
import { initTheme } from "./lib/theme";
import "./events";

window.addEventListener("popstate", () => { if (restoreFromHash()) renderFn(); });

initTheme();
initPwa();

// Seulement en build de prod : sous `vite dev`, un service worker qui cache les requêtes
// casserait le rechargement à chaud (HMR).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}

(async function init() {
  if (authToken()) {
    try {
      state.user = await api<User>("/auth/me");
      if (state.user) {
        state.draft.host = state.user.name;
        if (state.user.prefs) state.draft = { ...state.draft, ...(state.user.prefs as any) };
      }
    } catch { setAuthToken(null); }
  }
  const restored = restoreFromHash();
  if (!restored && authToken()) {
    state.view = "dashboard";
  }
  syncInitialHash();
  render();
})();
