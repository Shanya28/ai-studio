/** Arithmétique du produit. Aucun modèle n'a le droit de faire ces calculs. */

export const roundTo = (n: number, step = 500) => Math.round(n / step) * step;

export const formatMoney = (amount: number) => `${new Intl.NumberFormat("fr-FR").format(roundTo(amount))} FCFA`;
