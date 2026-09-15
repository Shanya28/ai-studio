/** Les quantités dépendent du nombre d'invitées : calcul en code, pas dans le prompt. */
export type ShoppingItem = { label: string; qty: number | null; checked: boolean };
export type ShoppingGroup = { group: string; items: ShoppingItem[] };

export function buildShopping(
  groups: { group: string; items: { label: string; perGuest: number | null; fixed: number | null }[] }[],
  guests: number
): ShoppingGroup[] {
  return groups.map((g) => ({
    group: g.group,
    items: g.items.map((it) => ({
      label: it.label,
      qty: it.perGuest != null ? Math.ceil(it.perGuest * guests) : it.fixed,
      checked: false,
    })),
  }));
}

/** Les horaires viennent d'offsets en minutes, pour rester justes quand l'heure de début change. */
export function buildSchedule(startTime: string, steps: { offsetMin: number; label: string }[]) {
  const [h, m] = startTime.split(":").map(Number);
  const base = (h ?? 18) * 60 + (m ?? 0);
  return steps
    .slice()
    .sort((a, b) => a.offsetMin - b.offsetMin)
    .map((s) => {
      const t = base + s.offsetMin;
      return { time: `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, label: s.label };
    });
}
