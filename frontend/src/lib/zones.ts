/** Onglets de chaque studio. Isolés dans leur propre module (sans dépendre des panneaux
    de rendu) pour que zonesOf() puisse être utilisé depuis state.ts sans import circulaire. */
export const ZONES: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["logistique", "Logistique"], ["jourj", "Jour J"], ["board", "Board"]];
/** Cérémonie (mariage, dot, baptême) : les temps, le pagne, les cotisations et les rôles
    remplacent le planning unique et la checklist du Jour J. */
export const ZONES_CEREMONY: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["temps", "Les temps"], ["pagne", "Pagne"], ["cotisations", "Cotisations"], ["roles", "Rôles"], ["logistique", "Logistique"], ["board", "Board"]];
export const ZONES_BRAND: [string, string][] = [["identite", "Identité"], ["visuel", "Visuel"], ["produits", "Produits"], ["lancement", "Lancement"], ["board", "Board"]];
/** Carrière Studio (clé « tech ») : une série d'onglets par entrée, le type du projet décide (state.ts, zonesOf). */
export const ZONES_TECH_CANDIDATURE: [string, string][] = [["cv", "CV"], ["lettre", "Lettre"], ["board", "Board"]];
export const ZONES_TECH_ENTRETIEN: [string, string][] = [["evaluation", "Ce qu'ils évaluent"], ["questions", "Questions"], ["exercices", "Exercices"], ["planning", "Planning"], ["jourj", "Jour J"], ["board", "Board"]];
export const ZONES_TECH_CAS: [string, string][] = [["histoire", "L'histoire"], ["oral", "Version entretien"], ["linkedin", "LinkedIn"], ["board", "Board"]];
export const ZONES_BEAUTY: [string, string][] = [
  ["profil", "Profil"], ["planning", "Mon planning"], ["routines", "Routines"], ["cheveux", "Soin cheveux"],
  ["levres", "Lèvres"], ["dents", "Dents"], ["corps", "Corps"], ["looks", "Looks"], ["shopping", "Shopping"], ["board", "Board"],
];
