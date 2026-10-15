import type { InvitationView, PaletteKey } from "../types";
import { PALETTES } from "./palettes";

/** Sous-ensemble d'un Project (ou d'un PublicInvite, voir types.ts) suffisant pour dessiner
    la carte : accepte les deux sans caster, la structure suffit. */
export interface InvitationSource {
  title: string;
  date: string | null;
  time: string | null;
  place: string | null;
  palette: PaletteKey;
  modules: { invitation?: Record<string, string> | null };
}

/** Reconstitue la carte d'invitation à partir des champs générés par le modèle (template, accroche, bas de carte)
    et des champs calculés côté projet (titre, date, lieu) : jamais de nouveau champ non validé. */
export function invitationView(p: InvitationSource): InvitationView {
  const m = p.modules.invitation || {};
  const c = PALETTES[p.palette].c;
  const dateFR = p.date ? new Date(p.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "date à confirmer";

  // Filtre de sécurité : jamais de MoMo, d'acompte ni de message technique "réponds sur le lien" sur une carte
  const sanitize = (text: string, fallback: string): string => {
    if (!text) return fallback;
    if (/\b(momo|mobile money|acompte|paiement|payer|versement|avance|frais|dépôt|depot|cagnotte)\b/i.test(text)) {
      return fallback;
    }
    if (/r[eé]ponds? sur le lien/i.test(text)) {
      return fallback;
    }
    return text;
  };

  const line1 = sanitize(m.line1 || "", "Tu es invitée");
  const line5 = sanitize(m.line5 || "", "Confirmation souhaitée");

  return {
    template: m.template || "arche", line1, line2: p.title,
    line3: `${dateFR} · ${p.time || "18:00"}`, line4: p.place || "À la maison",
    line5, rsvp: "Confirmation souhaitée",
    bg: c[0], ink: c[4], accent: c[2], palette: c,
  };
}
