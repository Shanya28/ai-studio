/** Onglets de chaque studio. Isolés dans leur propre module (sans dépendre des panneaux
    de rendu) pour que zonesOf() puisse être utilisé depuis state.ts sans import circulaire. */
export const ZONES: [string, string][] = [["apercu", "Aperçu"], ["vision", "Vision"], ["invitees", "Invitées"], ["logistique", "Logistique"], ["jourj", "Jour J"], ["board", "Board"]];
export const ZONES_BRAND: [string, string][] = [["identite", "Identité"], ["visuel", "Visuel"], ["produits", "Produits"], ["lancement", "Lancement"], ["board", "Board"]];
export const ZONES_BEAUTY: [string, string][] = [
  ["profil", "Profil"], ["planning", "Mon planning"], ["routines", "Routines"], ["cheveux", "Soin cheveux"],
  ["levres", "Lèvres"], ["dents", "Dents"], ["corps", "Corps"], ["looks", "Looks"], ["shopping", "Shopping"], ["board", "Board"],
];
