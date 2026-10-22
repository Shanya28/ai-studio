import type { NextFunction, Response } from "express";
import type { AuthedRequest } from "./middleware.js";
import { isPremium } from "../billing/index.js";

/** Garde côté serveur pour une fonctionnalité réservée à Creator. Créé en phase 1, pas encore
    branché sur une route : aucune fonctionnalité premium n'est encore retenue (voir le plan). */
export function requirePremium() {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    isPremium(req.userId!)
      .then((ok) => {
        if (!ok) return res.status(403).json({ error: "Fonctionnalité réservée à l'offre Créatrice", pourUtilisatrice: true, code: "PREMIUM_REQUIRED" });
        next();
      })
      .catch(next);
  };
}
