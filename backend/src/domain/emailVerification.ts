import { randomBytes, randomInt, createHash } from "crypto";

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 heures
/** Codes faux tolérés avant de détruire le code : 5 essais sur un million de combinaisons. */
export const MAX_VERIFICATION_ATTEMPTS = 5;
/** Codes encore valables en même temps pour une adresse. Se connecter avant d'avoir confirmé
    renvoie un code : sans ça, le code et le lien du premier email mouraient, et celle qui
    ouvrait ensuite ce premier email lisait « code invalide » (retour de test, 25 octobre 2026).
    Les essais faux restent comptés pour l'adresse entière, pas par code. */
export const MAX_PENDING_VERIFICATIONS = 5;

export function hashVerificationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateEmailVerification(): { code: string; token: string; hash: string; expiresAt: string } {
  // Code à 6 chiffres pour saisie manuelle mobile facile
  const code = randomInt(100000, 1000000).toString();
  // Jeton sécurisé de 32 octets pour lien cliquable par email
  const token = randomBytes(32).toString("hex");
  const hash = hashVerificationToken(token);
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MS).toISOString();
  return { code, token, hash, expiresAt };
}
