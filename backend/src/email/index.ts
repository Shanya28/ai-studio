/**
 * Envoi d'email transactionnel via l'API HTTP de Resend (pas de SDK, un simple fetch, dans le
 * même esprit que ai/images.ts pour Cloudflare). Sans RESEND_API_KEY, sendEmail() n'envoie rien et
 * journalise le contenu à la place : mode maquette, comme l'IA et les images, jamais un échec
 * silencieux ni une exception qui remonterait jusqu'à l'appelant.
 */
import { env, emailMode } from "../env.js";

const RESEND_URL = "https://api.resend.com/emails";

async function sendEmail(to: string, subject: string, html: string, mockLabel: string): Promise<void> {
  if (emailMode === "mock") {
    console.log(`[email maquette] ${mockLabel} pour ${to} : ${subject}`);
    return;
  }
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.resendApiKey}` },
      body: JSON.stringify({ from: env.resendFrom, to: [to], subject, html }),
    });
    if (!res.ok) console.error(`Envoi d'email refusé par Resend (${res.status}) : ${await res.text().catch(() => "")}`);
  } catch (err) {
    // Ne remonte jamais à l'appelant : un envoi qui échoue ne doit jamais faire échouer la
    // requête qui l'a déclenché (demande de reset, minuteur de rappels).
    console.error("Envoi d'email échoué :", err);
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail(to, "Réinitialise ton mot de passe · AI Studio for Girls",
    `<p>Tu as demandé à réinitialiser ton mot de passe sur AI Studio for Girls.</p>
     <p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p>
     <p>Ce lien expire dans une heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.</p>`,
    "Réinitialisation de mot de passe");
}

export async function sendGuestReminderEmail(to: string, eventTitle: string, message: string): Promise<void> {
  await sendEmail(to, `Rappel : ${eventTitle}`,
    `<p style="white-space:pre-wrap">${message.replace(/</g, "&lt;")}</p>
     <p style="color:#8A7A7C;font-size:12px;margin-top:24px">Envoyé automatiquement à la date prévue par l'organisatrice de l'événement via AI Studio for Girls.</p>`,
    "Rappel d'événement");
}
