/* ============================================================
   COUCHE API : le frontend appelle le backend, ne génère plus rien lui-même
   ============================================================ */
/** En développement, .env n'existe pas et Vite retombe sur le backend local.
    En production, VITE_API_BASE doit pointer vers le backend réellement déployé :
    voir frontend/.env.example. Sans ça, l'app compilée continuerait d'appeler
    localhost:3000, injoignable pour qui que ce soit d'autre que la machine de dev.
    "?." : import.meta.env n'existe que sous Vite, pas sous Node nu (voir tests/, qui importent
    state.ts et donc ce module sans passer par Vite). */
export const API_BASE = import.meta.env?.VITE_API_BASE || "http://localhost:3000";

/** Vrai quand l'appli en ligne a été compilée sans VITE_API_BASE : elle appellerait localhost,
    injoignable pour tout le monde. main.ts affiche alors un message clair au lieu d'échouer
    en silence à chaque action. */
export const apiMisconfigured = (): boolean =>
  typeof location !== "undefined" && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && /\/\/(localhost|127\.0\.0\.1)/.test(API_BASE);

/** Les photos arrivent du serveur en adresses relatives (/img/..., voir backend
    http/imageLinks.ts) : elles se chargent depuis le backend, pas depuis le site. Une URI data
    (brouillon pas encore envoyé, anciens projets) passe telle quelle. */
export const assetUrl = (u: string | null | undefined): string | null =>
  !u ? null : u.startsWith("/img/") ? API_BASE + u : u;

export function authToken(): string | null {
  try { return localStorage.getItem("wura_token") || localStorage.getItem("aistudio_token"); } catch { return null; }
}
export function setAuthToken(t: string | null): void {
  try {
    if (t) {
      localStorage.setItem("wura_token", t);
      localStorage.removeItem("aistudio_token");
    } else {
      localStorage.removeItem("wura_token");
      localStorage.removeItem("aistudio_token");
    }
  } catch {}
}

/** À la déconnexion ou à la suppression du compte : rien de la personne ne reste sur le
    téléphone (partagé, souvent). La session et les
    projets et photos gardés pour le hors ligne (public/sw.js). Thème et son restent : ce sont
    des réglages de l'appareil, pas des données du compte. */
export function forgetDeviceData(): void {
  setAuthToken(null);
  // Coordonnées tapées au temps du CV (studio retiré le 29 décembre 2026) : à ne pas laisser traîner.
  try { localStorage.removeItem("cv-contact"); } catch {}
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "clear-user-data" });
    void caches?.delete("wura-data-v1");
  } catch {}
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/** Le texte d'une réponse en erreur : tel quel quand le serveur l'a écrit pour l'utilisatrice
    (pourUtilisatrice, une phrase simple comme « Mot de passe incorrect »), sinon traduit par
    userFriendlyMessage, qui remplace les messages techniques par des phrases compréhensibles. */
export function messageOf(body: any, status: number): string {
  const raw = body?.error || body?.message;
  if (body?.pourUtilisatrice && typeof raw === "string" && raw) return raw;
  return userFriendlyMessage(raw || `Erreur serveur (${status})`, status);
}

export function userFriendlyMessage(raw: unknown, status = 0): string {
  if (!raw) return "Une petite erreur est survenue. Réessaie dans quelques instants.";
  const msg = typeof raw === "string" ? raw : (raw as any)?.message ? String((raw as any).message) : JSON.stringify(raw);
  const lower = msg.toLowerCase();

  // Erreurs réseau & connectivité
  if (lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("load failed") || lower.includes("econnrefused")) {
    return "Connexion impossible. Vérifie ta connexion internet ou réessaie dans quelques instants.";
  }

  // Codes HTTP clés
  // 401 sans message pour l'utilisatrice : c'est la session (« Session expirée », « Connexion
  // requise »). Un mot de passe faux répond aussi 401, mais avec pourUtilisatrice (messageOf).
  if (status === 401 || lower.includes("jwt") || lower.includes("non authentifié") || lower.includes("token expiré") || lower.includes("token invalide")) {
    return "Ta session a expiré. Reconnecte-toi pour continuer.";
  }
  if (status === 402 || lower.includes("project_locked") || lower.includes("verrouillé")) {
    return "Ce projet est à débloquer : à l'unité, ou avec l'offre Créatrice.";
  }
  if (status === 403 || lower.includes("interdit") || lower.includes("non autorisé")) {
    return "Tu n'as pas l'autorisation d'accéder à cette ressource.";
  }
  if (status === 404 || lower.includes("introuvable") || lower.includes("not found")) {
    return "Cet élément est introuvable ou a été déplacé.";
  }
  if (status === 429 || lower.includes("quota exceeded") || lower.includes("rate limit") || lower.includes("trop de requêtes")) {
    return "Beaucoup de demandes en ce moment. Patiente quelques secondes avant de réessayer.";
  }
  if (status >= 500 || lower.includes("erreur serveur") || lower.includes("internal server error")) {
    return "Un petit souci technique de notre côté. Réessaie dans quelques instants.";
  }

  // Messages d'authentification
  if (lower.includes("identifiants invalides") || lower.includes("mot de passe incorrect") || lower.includes("compte introuvable")) {
    return "Adresse email ou mot de passe incorrect.";
  }
  if (lower.includes("existe déjà") || lower.includes("already registered") || lower.includes("already exists")) {
    return "Un compte existe déjà avec cette adresse email. Connecte-toi directement.";
  }
  if (lower.includes("code") && (lower.includes("invalide") || lower.includes("expiré") || lower.includes("incorrect"))) {
    return "Le code de confirmation est incorrect ou a expiré. Demande un nouveau code.";
  }

  // Erreurs de validation techniques (Zod, JSON, etc.)
  if (lower.includes("zod") || lower.includes("validation error") || lower.includes("invalid input") || lower.includes("syntaxerror")) {
    return "Certaines informations saisies sont incomplètes ou incorrectes. Vérifie les champs du formulaire.";
  }

  // Message français déjà propre
  if (msg.length < 120 && !msg.includes("{") && !msg.includes("Error:") && !msg.includes("HTTP") && !msg.includes("TypeError")) {
    return msg;
  }

  return "Une petite erreur est survenue. Réessaie dans quelques instants.";
}

export async function api<T = any>(path: string, opts: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers || {}) };
  const token = authToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: opts.method || "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new ApiError("Le serveur met trop de temps à répondre.", 408);
    }
    throw new ApiError(userFriendlyMessage(err?.message || "Failed to fetch"), 0);
  }
  let body: any = null;
  try { body = await res.json(); } catch {}
  if (!res.ok) throw new ApiError(messageOf(body, res.status), res.status);
  return body as T;
}

/**
 * Comme api(), mais pour les endpoints qui répondent en NDJSON (un objet JSON par ligne) :
 * onEvent est appelé au fil de l'eau, à mesure que chaque ligne arrive, plutôt qu'une fois
 * la réponse entière reçue. Utilisé par l'écran de génération pour suivre les modules réels.
 */
export async function apiStream<T>(path: string, opts: ApiOptions, onEvent: (evt: T) => void): Promise<void> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers || {}) };
  const token = authToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: opts.method || "POST",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new ApiError("Le serveur met trop de temps à répondre.", 408);
    }
    throw new ApiError(userFriendlyMessage(err?.message || "Failed to fetch"), 0);
  }
  if (!res.ok) {
    let body: any = null;
    try { body = await res.json(); } catch {}
    throw new ApiError(messageOf(body, res.status), res.status);
  }
  if (!res.body) throw new ApiError("Réponse du serveur temporairement indisponible", 500);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line) onEvent(JSON.parse(line) as T);
    }
  }
  const rest = buffer.trim();
  if (rest) onEvent(JSON.parse(rest) as T);
}
