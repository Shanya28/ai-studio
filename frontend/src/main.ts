import "./fonts.css";
import "./styles.css";
import { api, authToken, setAuthToken, apiMisconfigured, API_BASE } from "./lib/api";
import type { User, Project } from "./types";
import { state, restoreFromHash, syncInitialHash, renderFn, replaceProject } from "./state";
import { render } from "./render";
import { initPwa } from "./lib/pwa";
import { initTheme } from "./lib/theme";
import "./events";

// Arrivée par un lien de parrainage (?ref=, voir state.ts referralLink) : le code attend
// l'inscription dans le stockage local (clé wura_ref, déclarée dans views/legal-cookies.ts),
// puis l'adresse est nettoyée pour qu'un lien recopié ne le transporte pas.
{
  const ref = new URLSearchParams(location.search).get("ref");
  if (ref && /^[a-z0-9]{8}$/.test(ref)) {
    try { localStorage.setItem("wura_ref", ref); } catch {}
    history.replaceState(null, "", location.pathname + location.hash);
  }
}

window.addEventListener("popstate", () => { if (restoreFromHash()) renderFn(); });

// Retour sur l'onglet (ou dans l'appli installée) après un moment : le projet ouvert est relu,
// pour voir les réponses arrivées par le lien public ou un rappel parti entre-temps. Pas de
// sondage en continu : une seule lecture au retour, et jamais pendant une saisie.
let hiddenAt = 0;
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (Date.now() - hiddenAt < 30_000 || state.view !== "project" || !state.current || !authToken()) return;
  const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
  if (typing) return;
  try { replaceProject(await api<Project>(`/projects/${state.current}`)); renderFn(); } catch { /* hors ligne : on garde ce qui est affiché */ }
});

initTheme();
initPwa();

// Seulement en build de prod : sous `vite dev`, un service worker qui cache les requêtes
// casserait le rechargement à chaud (HMR).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // L'adresse du backend passe au service worker : il garde les projets pour le hors ligne et les
  // photos en cache (public/sw.js), et il ne peut pas la lire lui-même.
  window.addEventListener("load", () => { navigator.serviceWorker.register(`/sw.js?api=${encodeURIComponent(API_BASE)}`).catch(() => {}); });
}

(async function init() {
  // Appli en ligne compilée sans VITE_API_BASE : chaque action échouerait en silence.
  if (apiMisconfigured()) {
    const rootEl = document.getElementById("root");
    if (rootEl) rootEl.innerHTML = `<div style="min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center;background:#FCF8F6;font-family:Georgia,serif;color:#2B1F22">
      <div><h2 style="margin:0 0 8px">Wura est en maintenance</h2><p style="font-family:sans-serif;color:#7E6F71;max-width:340px">Le site n'arrive pas à joindre son serveur. Réessaie un peu plus tard.</p></div></div>`;
    console.error("VITE_API_BASE manquant au build : l'appli appelle localhost. Ajoute VITE_API_BASE (adresse du backend) dans les variables de Vercel, puis redéploie.");
    return;
  }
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
            <button id="boot-reload" style="background:#B9837A;color:#fff;border:none;padding:12px 24px;border-radius:24px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(185,131,122,.3)">Recharger l'application</button>
          </div>
        `;
        // Écouteur plutôt qu'un onclick dans le HTML : la politique de sécurité du contenu
        // (vite.config.ts) interdit le JavaScript écrit dans les attributs.
        document.getElementById("boot-reload")?.addEventListener("click", () => {
          setAuthToken(null);
          location.reload();
        });
      }
    }
  }
})();
