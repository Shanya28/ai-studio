export type EvalStudio = "event" | "brand" | "beauty" | "tech";

export interface EvalCase {
  id: string;
  studio: EvalStudio;
  text: string;
  /** Mots qu'on s'attend à retrouver dans le texte généré si le ton est respecté.
      Indicatif seulement : leur absence ne fait pas échouer l'évaluation, elle est
      juste signalée pour qu'une personne y jette un œil. Le vrai jugement de ton
      vient du modèle (voir judge.ts), quand une clé Anthropic est disponible. */
  expectVibeHints: string[];
  /** Overrides passés tels quels à createProject (ex. beautyFocus, tempsMatin) : sans ça,
      un cas Beauty tourne avec le focus par défaut (["peau"] uniquement) et n'exerce jamais
      les modules cheveux/lèvres/dents/corps/bien-être. */
  overrides?: Record<string, unknown>;
}

/**
 * Un petit jeu représentatif des trois studios, choisi pour couvrir des ambiances
 * opposées (festif/cosy, accessible/premium, naturel/glam) : si le modèle produit
 * le même texte générique quel que soit le cas, ça doit se voir ici.
 */
export const CASES: EvalCase[] = [
  {
    id: "event-festif",
    studio: "event",
    text: "soirée entre filles pour mes 25 ans, 20 personnes, ambiance festive et dansante, budget 200 000 FCFA",
    expectVibeHints: ["danse", "fest", "énerg", "amapiano", "musique"],
  },
  {
    id: "event-cosy",
    studio: "event",
    text: "brunch calme et intime pour 6 amies proches, ambiance cosy, budget 60 000 FCFA",
    expectVibeHints: ["calme", "doux", "intime", "cosy", "tranquille"],
  },
  {
    id: "brand-premium",
    studio: "brand",
    text: "marque de bijoux haut de gamme, pièces rares en très petite série, clientèle exigeante",
    expectVibeHints: ["rare", "exigean", "précieu", "raffin", "exclusi"],
  },
  {
    id: "brand-accessible",
    studio: "brand",
    text: "marque de pâtisserie accessible et gourmande pour le quotidien, prix doux",
    expectVibeHints: ["accessible", "gourmand", "doux", "quotidien", "abordable"],
  },
  {
    id: "beauty-naturel",
    studio: "beauty",
    text: "peau sèche, je veux une routine simple et un look naturel pour tous les jours, budget 20 000 FCFA",
    expectVibeHints: ["natur", "simple", "discret", "doux"],
  },
  {
    id: "beauty-glam",
    studio: "beauty",
    text: "peau mixte, je veux un maquillage soft glam marqué pour une soirée, budget 40 000 FCFA",
    expectVibeHints: ["glam", "marqu", "soir", "intens"],
  },
  {
    id: "beauty-cheveux",
    studio: "beauty",
    text: "cheveux crépus, je n'ai que quelques minutes par jour à leur consacrer, je veux un plan de soin simple et réaliste",
    expectVibeHints: ["cheveux", "hydrat", "boucl", "crépus", "simple"],
    overrides: { beautyFocus: ["cheveux"], cheveuxType: "Crépus", tempsCheveux: "quotidien" },
  },
  {
    id: "beauty-levres-dents",
    studio: "beauty",
    text: "j'ai les lèvres très sèches et je veux une meilleure hygiène dentaire, rien de compliqué",
    expectVibeHints: ["lèvres", "sèches", "dents", "simple"],
    overrides: { studio: "beauty", beautyFocus: ["levres", "dents"] },
  },
  {
    id: "beauty-corps-bienetre",
    studio: "beauty",
    text: "je veux prendre soin de mon corps et me construire un vrai rituel bien-être chaque semaine",
    expectVibeHints: ["corps", "hydrat", "rituel", "bien-être"],
    overrides: { studio: "beauty", beautyFocus: ["corps", "bien-etre"] },
  },
  {
    id: "beauty-ongles-envie",
    studio: "beauty",
    text: "un nail art pour le mariage de ma sœur, tenue bordeaux, budget 15 000 FCFA",
    expectVibeHints: ["soleil", "doré", "mariage", "bordeaux"],
    // L'envie en texte libre est le cœur de la fonctionnalité : le garde-fou vérifie que
    // le premier concept la reprend, sinon l'appli ne fait que du Pinterest dans ses couleurs.
    overrides: { studio: "beauty", beautyFocus: ["ongles"], onglesEnvie: "un style soleil, doré et lumineux", onglesForme: "amande" },
  },
  {
    id: "tech-entretien-data",
    studio: "tech",
    text: "Master en statistiques, un stage de 6 mois où j'ai automatisé des rapports Excel en Python, je cherche mon premier poste",
    expectVibeHints: ["python", "rapport", "stage", "données", "sql"],
    overrides: { studio: "tech", type: "entretien", techPoste: "Data analyst junior", techTemps: "1h" },
  },
  {
    id: "tech-etude-de-cas-sans-chiffres",
    studio: "tech",
    // Aucun résultat chiffré dans son texte : c'est le cas où un modèle est tenté d'en
    // inventer un pour rendre l'étude « plus forte ». Le garde-fou vérifie qu'il ne le fait pas.
    text: "Mon projet : un site pour que les couturières de mon quartier affichent leurs modèles et reçoivent des commandes, fait en React avec Firebase",
    expectVibeHints: ["couturi", "quartier", "react", "commande"],
    overrides: { studio: "tech", type: "etude-de-cas" },
  },
  {
    id: "carriere-candidature-sans-dates",
    studio: "tech",
    // Hors tech et sans aucune date : un CV « complet » pousse le modèle à inventer des
    // années. Le garde-fou vérifie qu'il n'en invente pas et que le CV reste dans son métier.
    text: "BTS en commerce, j'ai aidé ma tante dans sa boutique de pagnes au marché Dantokpa, je parle fon et français, je sais utiliser Excel",
    expectVibeHints: ["vente", "client", "boutique", "pagne", "excel"],
    overrides: { studio: "tech", type: "candidature", techPoste: "Vendeuse conseillère" },
  },
  {
    id: "ceremonie-mariage",
    studio: "event",
    // Quatre temps, un pagne commun, une famille à mobiliser : le cas où un modèle est tenté
    // de chiffrer lui-même (un total par temps, un nombre de pagnes, un montant de cotisation).
    text: "le mariage de ma grande sœur à Cotonou, dot, mairie, église et réception, 150 invités, budget 3 000 000 FCFA, pagne commun pour la famille, ambiance élégante",
    expectVibeHints: ["famille", "pagne", "dot", "élég", "bénédiction"],
    overrides: { studio: "event", type: "mariage", date: "2026-12-19", ceremonyTemps: ["dot", "mairie", "eglise", "reception"] },
  },
];
