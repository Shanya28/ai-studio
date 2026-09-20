import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { store } from "../store/index.js";
import { AiError } from "../ai/client.js";
import { InsufficientCreditsError } from "../billing/index.js";

export type AuthedRequest = Request & { userId?: string };

export const sign = (userId: string) => jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: "30d" });

export function auth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Connexion requise" });
  try {
    const payload = jwt.verify(token, env.jwtSecret) as { sub: string };
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: "Session expirée" });
  }
}

/** À monter après auth() : ADMIN_EMAILS (voir env.ts) plutôt qu'un rôle en base, cohérent avec
    un service à une seule opératrice pour l'instant. Coûte une lecture en base par requête,
    négligeable vu le volume de la file d'attente de confirmation manuelle. */
export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = await store.findUserById(req.userId!);
  if (!user || !env.adminEmails.includes(user.email.toLowerCase()))
    return res.status(403).json({ error: "Accès réservé" });
  next();
}

/** Limite simple en mémoire. Les appels modèle coûtent de l'argent, ils sont limités à part. */
export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; reset: number }>();
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const key = `${req.userId ?? req.ip}:${req.route?.path ?? req.path}`;
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (entry.n >= max) {
      res.setHeader("Retry-After", Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ error: "Trop de demandes, réessaie dans un instant" });
    } else entry.n++;
    next();
  };
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AiError) {
    return res.status(502).json({ error: err.message, module: err.module, detail: err.detail });
  }
  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Requête invalide", issues: err.issues });
  }
  if (err instanceof InsufficientCreditsError) {
    return res.status(402).json({ error: err.message, code: "INSUFFICIENT_CREDITS", creditsNeeded: err.creditsNeeded });
  }
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
}

export const asyncRoute =
  (fn: (req: AuthedRequest, res: Response) => Promise<unknown>) =>
  (req: AuthedRequest, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);
