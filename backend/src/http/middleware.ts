import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { store } from "../store/index.js";
import { AiError } from "../ai/client.js";
import { ProjectLockedError } from "../billing/index.js";

export type AuthedRequest = Request & { userId?: string };

export const sign = (userId: string) => jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: "30d" });

/** Relit le compte à chaque requête (une lecture en base) : un jeton reste signé 30 jours, mais
    il ne vaut plus rien si le compte a été supprimé, s'il n'est pas confirmé (sessions ouvertes
    avant que la confirmation soit exigée), ou s'il a été émis avant le dernier changement de
    mot de passe. Comparaison à la seconde : iat n'a pas plus de précision. */
export function auth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Connexion requise" });
  let payload: { sub: string; iat?: number };
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] }) as { sub: string; iat?: number };
  } catch {
    return res.status(401).json({ error: "Session expirée" });
  }
  store.findUserById(payload.sub).then((user) => {
    if (!user || !user.emailVerified) return res.status(401).json({ error: "Session expirée" });
    if (user.passwordChangedAt && (payload.iat ?? 0) < Math.floor(Date.parse(user.passwordChangedAt) / 1000))
      return res.status(401).json({ error: "Session expirée" });
    req.userId = user.id;
    next();
  }).catch(next);
}

/** À monter après auth() : ADMIN_EMAILS (voir env.ts) plutôt qu'un rôle en base, cohérent avec
    un service à une seule opératrice pour l'instant. Coûte une lecture en base par requête,
    négligeable vu le volume de la file d'attente de confirmation manuelle. */
// emailVerified exigé : sans lui, il suffirait de s'inscrire avec une adresse de la liste
// qui n'a pas encore de compte pour devenir admin.
export const isAdminUser = (user: { email: string; emailVerified?: boolean } | null): boolean =>
  !!user && !!user.emailVerified && env.adminEmails.includes(user.email.toLowerCase());

export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = await store.findUserById(req.userId!);
  if (!isAdminUser(user)) return res.status(403).json({ error: "Accès réservé" });
  next();
}

/** Limite simple en mémoire. Les appels modèle coûtent de l'argent, ils sont limités à part. */
export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; reset: number }>();
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const key = `${req.userId ?? req.ip}:${req.route?.path ?? req.path}`;
    const now = Date.now();
    // Sans ménage, une rafale d'adresses différentes ferait grossir la table sans fin.
    if (hits.size > 10_000) for (const [k, e] of hits) if (e.reset < now) hits.delete(k);
    const entry = hits.get(key);
    if (!entry || entry.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (entry.n >= max) {
      res.setHeader("Retry-After", Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ error: "Trop de demandes, réessaie dans un instant", pourUtilisatrice: true });
    } else entry.n++;
    next();
  };
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AiError) {
    // detail (sortie brute du modèle, message du fournisseur) reste dans les journaux en production.
    if (env.nodeEnv === "production") console.error(err);
    return res.status(502).json({ error: err.message, module: err.module, detail: env.nodeEnv === "production" ? undefined : err.detail,
      pourUtilisatrice: err.forUser || undefined });
  }
  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Requête invalide", issues: err.issues });
  }
  if (err instanceof ProjectLockedError) {
    return res.status(402).json({ error: err.message, pourUtilisatrice: true, code: "PROJECT_LOCKED", projectId: err.projectId, priceFcfa: err.priceFcfa });
  }
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
}

export const asyncRoute =
  (fn: (req: AuthedRequest, res: Response) => Promise<unknown>) =>
  (req: AuthedRequest, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);
