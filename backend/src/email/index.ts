/**
 * Envoi d'email transactionnel via l'API HTTP de Resend (pas de SDK, un simple fetch, dans le
 * même esprit que ai/images.ts pour OpenAI). Sans RESEND_API_KEY, sendPasswordResetEmail()
 * n'envoie rien et journalise le lien à la place : mode maquette, comme l'IA et les images,
 * jamais un échec silencieux ni une exception qui remonterait jusqu'à la requête HTTP.
 */
import { env, emailMode } from "../env.js";

const RESEND_URL = "https://api.resend.com/emails";

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  if (emailMode === "mock") {
    console.log(`[email maquette] Réinitialisation de mot de passe pour ${to} : ${resetUrl}`);
    return;
  }
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.resendApiKey}` },
      body: JSON.stringify({
        from: env.resendFrom,
        to: [to],
        subject: "Réinitialise ton mot de passe — AI Studio for Girls",
        html: `<p>Tu as demandé à réinitialiser ton mot de passe sur AI Studio for Girls.</p>
          <p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p>
          <p>Ce lien expire dans une heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.</p>`,
      }),
    });
    if (!res.ok) console.error(`Envoi d'email refusé par Resend (${res.status}) : ${await res.text().catch(() => "")}`);
  } catch (err) {
    // Ne remonte jamais à l'appelant : la route /auth/forgot-password répond toujours pareil,
    // qu'un compte existe ou non, pour ne pas servir d'oracle à qui teste des adresses au hasard.
    console.error("Envoi d'email échoué :", err);
  }
}
