/** Onglets d'un projet. Isolés dans leur propre module (sans dépendre des panneaux de rendu)
    pour que state.ts puisse les utiliser sans import circulaire. « Récap » (board) n'est pas un
    onglet mais une entrée du menu Plus (views/project.ts). */
export const ZONES: [string, string][] = [["identite", "Marque"], ["produits", "Produits"], ["vitrine", "Boutique"], ["lancement", "Lancement"]];
