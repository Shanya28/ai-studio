import { api } from "./api";
import { state } from "../state";

/* ---------- « CONTINUER AVEC GOOGLE » ----------
   Le bouton officiel de Google (Google Identity Services) est dessiné dans #au-google après
   chaque rendu de l'écran de connexion (render.ts). Le script de Google n'est chargé que sur cet
   écran, jamais ailleurs : aucune autre page ne parle à Google. Le jeton reçu part au serveur,
   qui le vérifie lui-même (backend/src/http/googleAuth.ts). L'identifiant client vient du
   serveur (GET /auth/config) : une seule variable à poser, GOOGLE_CLIENT_ID sur Render. */

declare global { interface Window { google?: any } }

let clientId: string | null | undefined; // undefined : pas encore demandé
let script: Promise<void> | null = null;
let onCredential: ((credential: string) => void) | null = null;

export const googleClientId = () => clientId ?? null;

export async function loadGoogleConfig(): Promise<void> {
  if (clientId !== undefined) return;
  try { clientId = (await api<{ googleClientId: string | null }>("/auth/config")).googleClientId; }
  catch { clientId = null; }
}

function loadScript(): Promise<void> {
  script ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { script = null; reject(new Error("Google indisponible")); };
    document.head.appendChild(s);
  });
  return script;
}

let initialized = false;
export async function mountGoogleButton(handler: (credential: string) => void): Promise<void> {
  onCredential = handler;
  const box = document.getElementById("au-google");
  if (!box || !clientId) return;
  try { await loadScript(); } catch { return; }
  const g = window.google?.accounts?.id;
  if (!g) return;
  if (!initialized) {
    g.initialize({ client_id: clientId, callback: (r: { credential?: string }) => r.credential && onCredential?.(r.credential), ux_mode: "popup", auto_select: false });
    initialized = true;
  }
  const target = document.getElementById("au-google"); // le rendu a pu changer pendant le chargement
  if (!target || target.childElementCount) return;
  g.renderButton(target, {
    theme: document.documentElement.classList.contains("theme-dark") ? "filled_black" : "outline",
    size: "large", shape: "pill", locale: "fr", width: Math.min(target.clientWidth || 320, 400),
    text: state.auth.mode === "register" ? "signup_with" : "continue_with",
  });
}
