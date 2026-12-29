export interface EvalCase {
  id: string;
  text: string;
  /** Mots qu'on s'attend à retrouver dans le texte généré si le ton est respecté.
      Indicatif seulement : leur absence ne fait pas échouer l'évaluation, elle est
      juste signalée pour qu'une personne y jette un œil. Le vrai jugement de ton
      vient du modèle (voir judge.ts), quand une clé Gemini est disponible. */
  expectVibeHints: string[];
}

/** Deux marques opposées (premium/accessible) : si le modèle produit le même texte générique
    dans les deux cas, ça doit se voir ici. */
export const CASES: EvalCase[] = [
  {
    id: "brand-premium",
    text: "marque de bijoux haut de gamme, pièces rares en très petite série, clientèle exigeante",
    expectVibeHints: ["rare", "exigean", "précieu", "raffin", "exclusi"],
  },
  {
    id: "brand-accessible",
    text: "marque de pâtisserie accessible et gourmande pour le quotidien, prix doux",
    expectVibeHints: ["accessible", "gourmand", "doux", "quotidien", "abordable"],
  },
];
