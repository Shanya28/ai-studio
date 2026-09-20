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

function reminderText(p: Project): string {
  const m = p.modules.messages;
  if (m?.reminder) return m.reminder;
  if (m?.whatsapp) return m.whatsapp;
  const when = p.date ? new Date(p.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "bientôt";
  return `Petit rappel : ${p.title} approche (${when}${p.time ? ` à ${p.time}` : ""}${p.place ? `, ${p.place}` : ""}) ! On compte sur toi.`;
}

export async function checkAndSendDueReminders(): Promise<void> {
  const due = await store.listDueReminders(new Date().toISOString());
  for (const p of due) {
    const text = reminderText(p);
    const recipients = p.guestList.filter((g) => g.email);
    await Promise.all(recipients.map((g) => sendGuestReminderEmail(g.email!, p.title, text)));
    p.reminderSentAt = new Date().toISOString();
    await store.saveProject(p);
  }
}
