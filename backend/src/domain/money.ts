/** Arithmétique du produit. Aucun modèle n'a le droit de faire ces calculs. */

export const roundTo = (n: number, step = 500) => Math.round(n / step) * step;

export function formatMoney(amount: number, currency: "XOF" | "EUR" | "USD" = "XOF") {
  if (currency === "XOF") return `${new Intl.NumberFormat("fr-FR").format(roundTo(amount))} FCFA`;
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
}

export type BudgetLine = { cat: string; share: number; why: string; est: number; real: number };

/** Normalise les parts proposées par le modèle pour qu'elles fassent exactement 1, puis chiffre. */
export function buildBudget(
  total: number,
  lines: { cat: string; share: number; why: string }[]
): BudgetLine[] {
  const sum = lines.reduce((s, l) => s + l.share, 0);
  if (sum <= 0) throw new Error("Répartition budgétaire vide");
  const out = lines.map((l) => ({ ...l, share: l.share / sum, est: 0, real: 0 }));
  let allocated = 0;
  out.forEach((l, i) => {
    const raw = total * l.share;
    const est = i === out.length - 1 ? total - allocated : roundTo(raw);
    l.est = Math.max(0, est);
    allocated += l.est;
  });
  return out;
}

export const budgetTotals = (lines: BudgetLine[], total: number) => ({
  estimated: lines.reduce((s, l) => s + l.est, 0),
  spent: lines.reduce((s, l) => s + l.real, 0),
  remaining: Math.max(0, total - lines.reduce((s, l) => s + l.real, 0)),
});

export const perHead = (total: number, guests: number) => (guests > 0 ? total / guests : total);
export const tierOf = (ph: number) => (ph > 12000 ? "généreux" : ph > 6000 ? "équilibré" : "malin");
