/** Onglets de chaque studio. Isolés dans leur propre module (sans dépendre des panneaux
    de rendu) pour que zonesOf() puisse être utilisé depuis state.ts sans import circulaire.
    2 décembre 2026 (« surchargé, mélangé ») : libellés courts, et « Récap » (board) n'est plus
    un onglet mais une entrée du menu Plus (views/project.ts). Marque : Identité et Visuel
    réunis sous la clé identite (panels/brand.ts accepte encore visuel). */
export const ZONES: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["logistique", "Logistique"], ["jourj", "Jour J"]];
/** Cérémonie (mariage, dot, baptême) : les temps, le pagne, les cotisations et les rôles
    remplacent le planning unique et la checklist du Jour J. */
export const ZONES_CEREMONY: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["temps", "Les temps"], ["pagne", "Pagne"], ["cotisations", "Cotisations"], ["roles", "Rôles"], ["logistique", "Logistique"]];
export const ZONES_BRAND: [string, string][] = [["identite", "Marque"], ["produits", "Produits"], ["vitrine", "Boutique"], ["lancement", "Lancement"]];
/** Carrière Studio (clé « tech ») : une série d'onglets par entrée, le type du projet décide (state.ts, zonesOf). */
export const ZONES_TECH_CANDIDATURE: [string, string][] = [["cv", "CV"], ["lettre", "Lettre"], ["nego", "Salaire"]];
export const ZONES_TECH_ENTRETIEN: [string, string][] = [["evaluation", "Compétences"], ["questions", "Questions"], ["exercices", "Exercices"], ["planning", "Planning"], ["nego", "Salaire"], ["jourj", "Jour J"]];
export const ZONES_TECH_CAS: [string, string][] = [["histoire", "L'histoire"], ["oral", "À l'oral"], ["nego", "Salaire"], ["linkedin", "LinkedIn"]];
export const ZONES_BEAUTY: [string, string][] = [
  ["profil", "Profil"], ["planning", "Planning"], ["routines", "Routines"], ["cheveux", "Cheveux"],
  ["levres", "Lèvres"], ["dents", "Dents"], ["corps", "Corps"], ["looks", "Looks"], ["shopping", "Achats"],
];

/** Money Studio : onglets adaptés par parcours (budget, business, épargne). */
export const ZONES_MONEY_BUDGET: [string, string][] = [["repartition", "Répartition"], ["enveloppes", "Enveloppes"], ["conseils", "Conseils"]];
export const ZONES_MONEY_BUSINESS: [string, string][] = [["rentabilite", "Prix et marges"], ["seuil", "Seuil"], ["leviers", "Leviers"]];
export const ZONES_MONEY_SAVINGS: [string, string][] = [["objectif", "Objectif"], ["challenge", "Challenge"], ["regles", "Règles"]];
