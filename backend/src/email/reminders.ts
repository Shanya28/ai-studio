/**
 * Rappels par email programmés (Event Studio, module "Messages") : envoyés une seule fois, à
 * toutes les invitées de guestList qui ont un email renseigné. checkAndSendDueReminders() est
 * appelée par un minuteur toutes les minutes (voir index.ts, jamais depuis createApp() : un
 * minuteur qui tourne pendant les tests fuirait d'une exécution à l'autre).
 *
 * Limite connue : un minuteur en mémoire de processus ne survit pas à une mise en veille du
 * serveur (plan gratuit Render par exemple). Suffisant pour un service à faible volume ; un
 * déclencheur externe (cron HTTP) serait plus robuste si ça devient un problème réel.
 */
import { store } from "../store/index.js";
import type { Project } from "../ai/orchestrator.js";
import { sendGuestReminderEmail } from "./index.js";
import { emailMode } from "../env.js";

function reminderText(p: Project): string {
  const m = p.modules.messages;
  if (m?.reminder) return m.reminder;
  if (m?.whatsapp) return m.whatsapp;
  const when = p.date ? new Date(p.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "bientôt";
  return `Petit rappel : ${p.title} approche (${when}${p.time ? ` à ${p.time}` : ""}${p.place ? `, ${p.place}` : ""}) ! On compte sur toi.`;
}

/** Un rappel sert les invitées, pas une liste d'adresses quelconques : au-delà, le serveur
    deviendrait un relais d'envoi en masse depuis le domaine de Wura. */
export const MAX_REMINDER_RECIPIENTS = 150;
/** Toutes ses fêtes confondues, par jour (en mémoire de processus, remis à zéro au redémarrage). */
export const MAX_REMINDERS_PER_USER_PER_DAY = 300;
/** Passages du minuteur au-delà desquels on n'insiste plus pour les adresses qui échouent. */
const MAX_ATTEMPTS = 3;
/** Resend accepte quelques envois par seconde : un par un, espacés, plutôt que tous d'un coup. */
const PACE_MS = emailMode === "resend" ? 600 : 0;

const sentToday = new Map<string, { day: string; n: number }>();
const quotaLeft = (userId: string) => {
  const day = new Date().toISOString().slice(0, 10);
  const e = sentToday.get(userId);
  return !e || e.day !== day ? MAX_REMINDERS_PER_USER_PER_DAY : MAX_REMINDERS_PER_USER_PER_DAY - e.n;
};
const countSent = (userId: string) => {
  const day = new Date().toISOString().slice(0, 10);
  const e = sentToday.get(userId);
  sentToday.set(userId, !e || e.day !== day ? { day, n: 1 } : { day, n: e.n + 1 });
};

/** Chaque adresse servie est retenue (reminderDelivered, hors guestList que l'organisatrice
    réécrit en entier) : un passage suivant ne renvoie qu'aux adresses qui ont échoué, et le
    rappel n'est marqué envoyé qu'une fois toutes servies ou les tentatives épuisées. */
let running = false;
export async function checkAndSendDueReminders(): Promise<void> {
  // Un passage espacé peut dépasser la minute du minuteur : le suivant attend son tour au lieu
  // de renvoyer aux adresses que le premier n'a pas encore enregistrées.
  if (running) return;
  running = true;
  try { await sendDue(); } finally { running = false; }
}

async function sendDue(): Promise<void> {
  const due = await store.listDueReminders(new Date().toISOString());
  for (const p of due) {
    const text = reminderText(p);
    const delivered = new Set((p.reminderDelivered ?? []).map((e) => e.toLowerCase()));
    const emails = [...new Set(p.guestList.map((g) => g.email?.toLowerCase()).filter((e): e is string => !!e))]
      .slice(0, MAX_REMINDER_RECIPIENTS);
    for (const to of emails) {
      if (delivered.has(to)) continue;
      if (quotaLeft(p.userId) <= 0) break;
      if (await sendGuestReminderEmail(to, p.title, text)) { delivered.add(to); countSent(p.userId); }
      if (PACE_MS) await new Promise((r) => setTimeout(r, PACE_MS));
    }
    p.reminderDelivered = [...delivered];
    p.reminderAttempts = (p.reminderAttempts ?? 0) + 1;
    if (emails.every((e) => delivered.has(e)) || p.reminderAttempts >= MAX_ATTEMPTS) p.reminderSentAt = new Date().toISOString();
    await store.saveProject(p);
  }
}
