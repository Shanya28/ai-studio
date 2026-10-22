/* ---------- CONTACT WHATSAPP ----------
   Un humain joignable, pas un chatbot : le lien ouvre une conversation avec l'opératrice. Le
   numéro vient de VITE_WHATSAPP_NUMBER (format international sans +, ex : 229XXXXXXXXXX), pas
   du code, pour ne pas le publier dans le dépôt. Sans lui, aucun lien n'est affiché. */
const NUMBER = (import.meta.env?.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

/** Lien wa.me avec un message prérempli, ou null si aucun numéro n'est configuré. */
export function whatsappUrl(text?: string): string | null {
  if (!NUMBER) return null;
  return `https://wa.me/${NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Un numéro tapé par l'utilisatrice, au format qu'attend wa.me (international, sans +). Un
    numéro béninois local (8 chiffres, ou 10 depuis le passage au 01 en 2024) reçoit l'indicatif
    229 ; un numéro déjà international (+ ou 00 devant) reste tel quel. */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const international = /^\s*(\+|00)/.test(phone);
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (!international && (d.length === 8 || d.length === 10)) d = `229${d}`;
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/** Conversation WhatsApp avec ce numéro, ou, sans numéro, WhatsApp demande à qui l'envoyer. */
export const waTo = (phone: string | null | undefined, text: string): string =>
  `https://wa.me/${waNumber(phone) ?? ""}?text=${encodeURIComponent(text)}`;

/** Lien prêt à poser dans une vue, ou chaîne vide sans numéro configuré. */
export function whatsappLink(label: string, text?: string, attrs = ""): string {
  const url = whatsappUrl(text);
  return url ? `<a href="${url}" target="_blank" rel="noopener" ${attrs}>${label}</a>` : "";
}
