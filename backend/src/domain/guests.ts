/** Liste des invitées : l'organisatrice envoie la liste entière (ajout, statut, email, retrait),
    pendant que des invitées répondent par le lien public. Sans fusion, une liste préparée sur un
    écran ouvert depuis dix minutes effaçait les réponses arrivées entre-temps. */

type Guest = { name: string };

const keyOf = (name: string) => name.trim().toLowerCase();

/**
 * current : la liste en base. sent : celle que l'organisatrice envoie. seen : les noms que son
 * écran connaissait. Une invitée en base que l'écran ne connaissait pas (arrivée par le lien
 * pendant ce temps) est gardée, sauf si la liste envoyée porte déjà ce nom. Un nom connu et
 * absent de la liste envoyée a été retiré exprès. Sans seen, la liste envoyée remplace tout.
 */
export function mergeGuests<T extends Guest>(current: T[], sent: T[], seen?: string[], max = 1000): T[] {
  if (!seen) return sent;
  const known = new Set(seen.map(keyOf));
  const inSent = new Set(sent.map((g) => keyOf(g.name)));
  const arrived = current.filter((g) => !known.has(keyOf(g.name)) && !inSent.has(keyOf(g.name)));
  return [...sent, ...arrived].slice(0, max);
}
