/** Jetons de réinitialisation de mot de passe : générés et hachés ici, jamais stockés en clair
    (voir store.createPasswordReset). Une fuite de la base ne suffit pas à réinitialiser un
    compte à la place de sa propriétaire, seul le jeton envoyé par email le permet. */
import { randomBytes, createHash } from "crypto";

export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateResetToken(): { token: string; hash: string; expiresAt: string } {
  const token = randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString() };
}
