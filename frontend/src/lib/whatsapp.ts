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

/** Lien prêt à poser dans une vue, ou chaîne vide sans numéro configuré. */
export function whatsappLink(label: string, text?: string, attrs = ""): string {
  const url = whatsappUrl(text);
  return url ? `<a href="${url}" target="_blank" rel="noopener" ${attrs}>${label}</a>` : "";
}
