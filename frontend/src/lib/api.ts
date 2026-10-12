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
}

export async function api<T = any>(path: string, opts: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers || {}) };
  const token = authToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API_BASE + path, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  let body: any = null;
  try { body = await res.json(); } catch {}
  if (!res.ok) throw new ApiError(body?.error || `Erreur serveur (${res.status})`, res.status);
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
  const res = await fetch(API_BASE + path, {
    method: opts.method || "POST",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    let body: any = null;
    try { body = await res.json(); } catch {}
    throw new ApiError(body?.error || `Erreur serveur (${res.status})`, res.status);
  }
  if (!res.body) throw new ApiError("Réponse invalide du serveur", 500);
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
