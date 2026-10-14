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
  try {
    if (authToken()) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
          state.user = await api<User>("/auth/me", { signal: controller.signal });
          if (state.user) {
            state.draft.host = state.user.name;
            if (state.user.prefs) state.draft = { ...state.draft, ...(state.user.prefs as any) };
          }
        } finally {
          clearTimeout(timer);
        }
      } catch (err: any) {
        if (err?.status === 401) {
          setAuthToken(null);
        }
      }
    }
    const restored = restoreFromHash();
    if (!restored && authToken()) {
      state.view = "dashboard";
    }
    syncInitialHash();
  } catch (initErr) {
    console.error("Initialisation Wura :", initErr);
  } finally {
    try {
      render();
    } catch (renderErr) {
      console.error("Erreur de rendu initial :", renderErr);
      const rootEl = document.getElementById("root");
      if (rootEl) {
        rootEl.innerHTML = `
          <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;background:#FCF8F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
            <img src="/icons/logo-mark.png" alt="Wura" width="56" height="56" style="border-radius:14px;box-shadow:0 4px 14px rgba(58,42,45,.16);margin-bottom:14px">
            <h2 style="color:#2B1F22;font-family:Georgia,serif;font-size:22px;margin:0 0 6px">Wura · Maison de Création</h2>
            <p style="color:#7E6F71;font-size:14px;max-width:320px;margin:0 0 20px;line-height:1.5">Un petit imprévu est survenu lors du lancement.</p>
            <button onclick="localStorage.removeItem('wura_token');localStorage.removeItem('aistudio_token');location.reload()" style="background:#B9837A;color:#fff;border:none;padding:12px 24px;border-radius:24px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(185,131,122,.3)">Recharger l'application</button>
          </div>
        `;
      }
    }
  }
})();
