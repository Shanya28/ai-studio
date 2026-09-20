import "./fonts.css";
import "./styles.css";
import { api, authToken, setAuthToken } from "./lib/api";
import type { User } from "./types";
import { state, restoreFromHash, syncInitialHash, loadPublicInvite, renderFn } from "./state";
import { render } from "./render";
import "./events";

window.addEventListener("popstate", () => { if (restoreFromHash()) renderFn(); });

// Seulement en build de prod : sous `vite dev`, un service worker qui cache les requêtes
// casserait le rechargement à chaud (HMR).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}

(async function init() {
  // Lien d'invitation (#/i/:slug) : jamais de compte requis, on court-circuite l'auth.
  const invite = location.hash.match(/^#\/i\/([^/]+)$/);
  if (invite) return loadPublicInvite(invite[1]!);

  if (authToken()) {
    try {
      state.user = await api<User>("/auth/me");
      if (state.user.prefs) state.draft = { ...state.draft, ...(state.user.prefs as any) };
    } catch { setAuthToken(null); }
  }
  restoreFromHash();
  syncInitialHash();
  render();
})();
