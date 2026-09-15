export type Checkable = Record<string, boolean>;

/** 30 % pour un projet généré, 65 % pour l'avancement, 5 % pour les premières réponses RSVP. */
export function progress(checked: Checkable, total: number, hasRsvp = false) {
  const done = Object.values(checked).filter(Boolean).length;
  const base = total > 0 ? Math.round((done / total) * 65) : 0;
  return Math.min(99, 30 + base + (hasRsvp ? 5 : 0));
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "projet";
