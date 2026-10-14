/* ============================================================
   COUCHE API : le frontend appelle le backend, ne génère plus rien lui-même
   ============================================================ */
/** En développement, .env n'existe pas et Vite retombe sur le backend local.
    En production, VITE_API_BASE doit pointer vers le backend réellement déployé :
    voir frontend/.env.example. Sans ça, l'app compilée continuerait d'appeler
    localhost:3000, injoignable pour qui que ce soit d'autre que la machine de dev.
    "?." : import.meta.env n'existe que sous Vite, pas sous Node nu (voir tests/, qui importent
    state.ts et donc ce module sans passer par Vite). */
const API_BASE = import.meta.env?.VITE_API_BASE || "http://localhost:3000";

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

export function userFriendlyMessage(raw: unknown, status = 0): string {
  if (!raw) return "Une petite erreur est survenue. Réessaie dans quelques instants.";
  const msg = typeof raw === "string" ? raw : (raw as any)?.message ? String((raw as any).message) : JSON.stringify(raw);
  const lower = msg.toLowerCase();

  // Erreurs réseau & connectivité
  if (lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("load failed") || lower.includes("econnrefused")) {
    return "Connexion impossible. Vérifie ta connexion internet ou réessaie dans quelques instants.";
  }

  // Codes HTTP clés
  if (status === 401 || lower.includes("jwt") || lower.includes("non authentifié") || lower.includes("token expiré") || lower.includes("token invalide")) {
    return "Ta session a expiré. Reconnecte-toi pour continuer.";
  }
  if (status === 402 || lower.includes("project_locked") || lower.includes("verrouillé")) {
    return "Ce projet nécessite l'accès Créatrice pour être débloqué.";
  }
  if (status === 403 || lower.includes("interdit") || lower.includes("non autorisé")) {
    return "Tu n'as pas l'autorisation d'accéder à cette ressource.";
  }
  if (status === 404 || lower.includes("introuvable") || lower.includes("not found")) {
    return "Cet élément est introuvable ou a été déplacé.";
  }
  if (status === 429 || lower.includes("quota exceeded") || lower.includes("rate limit") || lower.includes("trop de requêtes")) {
    return "L'Atelier est très sollicité en ce moment. Patiente quelques secondes avant de réessayer.";
  }
  if (status >= 500 || lower.includes("erreur serveur") || lower.includes("internal server error")) {
    return "L'Atelier a rencontré un petit imprévu technique. Réessaie dans quelques instants.";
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
  if (!res.ok) {
    const raw = body?.error || `Erreur serveur (${res.status})`;
    throw new ApiError(userFriendlyMessage(raw, res.status), res.status);
  }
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
    const raw = body?.error || `Erreur serveur (${res.status})`;
    throw new ApiError(userFriendlyMessage(raw, res.status), res.status);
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
