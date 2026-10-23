/** Onglets de chaque studio. Isolés dans leur propre module (sans dépendre des panneaux
    de rendu) pour que zonesOf() puisse être utilisé depuis state.ts sans import circulaire. */
export const ZONES: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["logistique", "Logistique"], ["jourj", "Jour J"], ["board", "Récap"]];
/** Cérémonie (mariage, dot, baptême) : les temps, le pagne, les cotisations et les rôles
    remplacent le planning unique et la checklist du Jour J. */
export const ZONES_CEREMONY: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["temps", "Les temps"], ["pagne", "Pagne"], ["cotisations", "Cotisations"], ["roles", "Rôles"], ["logistique", "Logistique"], ["board", "Récap"]];
export const ZONES_BRAND: [string, string][] = [["identite", "Identité"], ["visuel", "Visuel"], ["produits", "Produits"], ["vitrine", "Vitrine & Bio"], ["lancement", "Lancement"], ["board", "Récap"]];
/** Carrière Studio (clé « tech ») : une série d'onglets par entrée, le type du projet décide (state.ts, zonesOf). */
export const ZONES_TECH_CANDIDATURE: [string, string][] = [["cv", "CV"], ["lettre", "Lettre"], ["nego", "Négociation"], ["board", "Récap"]];
export const ZONES_TECH_ENTRETIEN: [string, string][] = [["evaluation", "Ce qu'ils évaluent"], ["questions", "Questions"], ["exercices", "Exercices"], ["planning", "Planning"], ["nego", "Négociation"], ["jourj", "Jour J"], ["board", "Récap"]];
export const ZONES_TECH_CAS: [string, string][] = [["histoire", "L'histoire"], ["oral", "Version entretien"], ["nego", "Négociation"], ["linkedin", "LinkedIn"], ["board", "Récap"]];
export const ZONES_BEAUTY: [string, string][] = [
  ["profil", "Profil"], ["planning", "Mon planning"], ["routines", "Routines"], ["cheveux", "Soin cheveux"],
  ["levres", "Lèvres"], ["dents", "Dents"], ["corps", "Corps"], ["looks", "Looks"], ["shopping", "Shopping"], ["board", "Récap"],
];

/** Money Studio : onglets adaptés par parcours (budget, business, épargne). */
export const ZONES_MONEY_BUDGET: [string, string][] = [["repartition", "Répartition 50/30/20"], ["enveloppes", "Enveloppes MoMo/Cash"], ["conseils", "Conseils & Actions"], ["board", "Récap"]];
export const ZONES_MONEY_BUSINESS: [string, string][] = [["rentabilite", "Prix & Marges"], ["seuil", "Point Mort"], ["leviers", "Leviers de rentabilité"], ["board", "Récap"]];
export const ZONES_MONEY_SAVINGS: [string, string][] = [["objectif", "Mon Objectif"], ["challenge", "Challenge d'Épargne"], ["regles", "Règles anti-dépenses"], ["board", "Récap"]];

