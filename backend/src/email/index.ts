/**
 * Envoi d'email transactionnel via l'API HTTP de Resend (pas de SDK, un simple fetch, dans le
 * même esprit que ai/images.ts pour Cloudflare). Sans RESEND_API_KEY, sendEmail() n'envoie rien et
 * journalise le contenu à la place : mode maquette, comme l'IA et les images, jamais un échec
 * silencieux ni une exception qui remonterait jusqu'à l'appelant.
 */
import { env, emailMode } from "../env.js";

const RESEND_URL = "https://api.resend.com/emails";

/** Depuis le démarrage du serveur, pour la santé du service (espace de gestion). En mémoire :
    un redémarrage remet à zéro, suffisant pour repérer une panne d'envoi en cours. */
export const emailStats = { sent: 0, failed: 0, lastError: null as string | null, lastErrorAt: null as string | null };
const failedEmail = (why: string) => { emailStats.failed++; emailStats.lastError = why.slice(0, 200); emailStats.lastErrorAt = new Date().toISOString(); };

/** Vrai si l'email est parti (ou, en maquette, journalisé) : les rappels s'en servent pour ne
    marquer reçues que les invitées réellement servies. */
async function sendEmail(to: string, subject: string, html: string, mockLabel: string): Promise<boolean> {
  if (emailMode === "mock") {
    console.log(`[email maquette] ${mockLabel} pour ${to} : ${subject}`);
    return true;
  }
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.resendApiKey}` },
      body: JSON.stringify({ from: env.resendFrom, to: [to], subject, html }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`Envoi d'email refusé par Resend (${res.status}) : ${body}`);
      failedEmail(`Resend ${res.status} : ${body}`);
      return false;
    }
    emailStats.sent++;
    return true;
  } catch (err) {
    // Ne remonte jamais à l'appelant : un envoi qui échoue ne doit jamais faire échouer la
    // requête qui l'a déclenché (demande de reset, minuteur de rappels).
    console.error("Envoi d'email échoué :", err);
    failedEmail(String(err));
    return false;
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail(to, "Réinitialise ton mot de passe · Wura",
    `<p>Tu as demandé à réinitialiser ton mot de passe sur Wura (Maison de Création).</p>
     <p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p>
     <p>Ce lien expire dans une heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.</p>`,
    "Réinitialisation de mot de passe");
}

export async function sendVerificationEmail(to: string, name: string, code: string, verifyUrl: string): Promise<void> {
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:540px;margin:0 auto;background:#FCF8F6;border-radius:18px;overflow:hidden;border:1px solid #EADBDA;padding:32px 28px;color:#2B1F22">
      <div style="text-align:center;margin-bottom:24px">
        <h1 style="margin:0;font-size:24px;color:#2B1F22;letter-spacing:-0.5px">Wura</h1>
        <p style="margin:2px 0 0;font-size:13px;font-style:italic;color:#B9837A">Maison de Création</p>
      </div>
      <h2 style="font-size:19px;margin:0 0 12px;color:#2B1F22">Bienvenue dans la Maison, ${name.replace(/</g, "&lt;")} !</h2>
      <p style="font-size:14.5px;line-height:1.55;color:#4A3B3E;margin:0 0 20px">
        Pour finaliser ton inscription et accéder à tes studios (Événements, Marque, Beauté, Finances, Carrière), saisis ce code de confirmation dans l'application mobile :
      </p>
      <div style="background:#FFF;border:1.5px dashed #B9837A;border-radius:14px;padding:18px;text-align:center;margin:0 0 22px">
        <span style="font-size:32px;font-weight:700;letter-spacing:7px;color:#2B1F22;font-family:monospace">${code}</span>
      </div>
      <p style="font-size:14px;color:#4A3B3E;margin:0 0 18px;text-align:center">Ou clique directement ci-dessous pour confirmer :</p>
      <div style="text-align:center;margin-bottom:26px">
        <a href="${verifyUrl}" style="display:inline-block;background:#B9837A;color:#FFFFFF;text-decoration:none;padding:13px 26px;border-radius:24px;font-weight:600;font-size:14.5px;box-shadow:0 3px 8px rgba(185,131,122,0.35)">Confirmer mon adresse email</a>
      </div>
      <p style="font-size:12px;color:#8A7A7C;line-height:1.45;margin:0;border-top:1px solid #EADBDA;padding-top:16px;text-align:center">
        Ce code est valable pendant 24 heures. Si tu n'as pas créé de compte sur Wura, ignore simplement cet email.
      </p>
    </div>
  `;
  await sendEmail(to, `${code} est ton code de confirmation · Wura`, html, "Confirmation d'inscription");
}

export async function sendGuestReminderEmail(to: string, eventTitle: string, message: string): Promise<boolean> {
  return sendEmail(to, `Rappel : ${eventTitle}`,
    `<p style="white-space:pre-wrap">${message.replace(/</g, "&lt;")}</p>
     <p style="color:#8A7A7C;font-size:12px;margin-top:24px">Envoyé automatiquement à la date prévue par l'organisatrice de l'événement via Wura.</p>`,
    "Rappel d'événement");
}

