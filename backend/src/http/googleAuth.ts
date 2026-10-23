import { createPublicKey } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../env.js";

/**
 * Connexion « Continuer avec Google » : le navigateur reçoit de Google un jeton d'identité
 * (un JWT signé par Google), le serveur le vérifie lui-même avant de croire l'adresse qu'il
 * porte. Signature contrôlée avec les clés publiques de Google (relues selon leur durée de
 * cache), émetteur Google, destinataire = notre identifiant client, adresse vérifiée par Google.
 * Pas de bibliothèque Google : jsonwebtoken et node:crypto suffisent.
 */
export type GoogleIdentity = { email: string; name: string | null; sub: string };

const CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
let certs: { keys: Map<string, string>; until: number } | null = null;

async function publicKey(kid: string): Promise<string | null> {
  if (!certs || certs.until < Date.now() || !certs.keys.has(kid)) {
    const res = await fetch(CERTS_URL);
    if (!res.ok) throw new Error(`Clés Google illisibles (${res.status})`);
    const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get("cache-control") ?? "")?.[1] ?? 3600);
    const body = (await res.json()) as { keys: (Record<string, string> & { kid: string })[] };
    certs = {
      keys: new Map(body.keys.map((k) => [k.kid, createPublicKey({ key: k, format: "jwk" }).export({ type: "spki", format: "pem" }).toString()])),
      until: Date.now() + maxAge * 1000,
    };
  }
  return certs.keys.get(kid) ?? null;
}

export async function verifyWithGoogleKeys(idToken: string): Promise<GoogleIdentity | null> {
  if (!env.googleClientId) return null;
  const decoded = jwt.decode(idToken, { complete: true });
  const kid = decoded && typeof decoded === "object" ? decoded.header.kid : undefined;
  if (!kid) return null;
  const pem = await publicKey(kid);
  if (!pem) return null;
  try {
    const p = jwt.verify(idToken, pem, {
      algorithms: ["RS256"], audience: env.googleClientId, issuer: ["accounts.google.com", "https://accounts.google.com"],
    }) as jwt.JwtPayload & { email?: string; email_verified?: boolean | string; name?: string; given_name?: string };
    if (!p.email || !(p.email_verified === true || p.email_verified === "true") || !p.sub) return null;
    return { email: p.email.toLowerCase(), name: p.given_name ?? p.name ?? null, sub: p.sub };
  } catch {
    return null;
  }
}

/** Remplaçable par les tests, qui n'ont ni réseau ni jeton signé par Google. */
let verifier: (idToken: string) => Promise<GoogleIdentity | null> = verifyWithGoogleKeys;
export const setGoogleVerifier = (fn: typeof verifier) => { verifier = fn; };
export const verifyGoogleIdToken = (idToken: string) => verifier(idToken);
