/**
 * Catalogue curé à la main, courant 2026. Chaque marque est réelle et son origine reflète
 * ce qui a été vérifié par recherche, pas une supposition :
 * - "cotonou" : marque confirmée en vente à Cotonou (ex. Labotê Cosmétiques, Ménontin, qui
 *   annonce elle-même vendre CeraVe et Topicrem parmi plus de 20 marques de parapharmacie),
 *   ou marque de parapharmacie standard largement distribuée dans le réseau des pharmacies
 *   d'Afrique de l'Ouest (La Roche-Posay, Bioderma, Avène, Eucerin, Cetaphil, Nivea).
 * - "internationale" : marque réelle et notoire, sans confirmation d'un point de vente
 *   physique à Cotonou au moment de la curation ; achat réaliste via Jumia Bénin (jumia.bj,
 *   qui livre à Cotonou) ou une boutique de cosmétiques importés, jamais présentée comme
 *   trouvable en pharmacie locale.
 * Les prix sont des fourchettes RÉALISTES pour le marché ouest-africain (estimations, pas
 * une capture de caisse), à revalider périodiquement : ce sont des ordres de grandeur pour
 * calculer un budget total plausible, pas des prix affichés en boutique au FCFA près.
 */

export type BeautyCategory = "nettoyant" | "hydratant" | "serum" | "spf" | "traitement" | "maquillage" | "cheveux" | "ongles";
export type BeautyOrigin = "cotonou" | "internationale";
export type SkinType = "Sèche" | "Mixte" | "Mixte à grasse" | "Grasse" | "Sensible" | "Normale";

export interface BeautyCatalogItem {
  id: string;
  brand: string;
  product: string;
  category: BeautyCategory;
  origin: BeautyOrigin;
  whereToFind: string;
  priceMinFcfa: number;
  priceMaxFcfa: number;
  skinTypes: SkinType[];
  tags: string[];
}

const ALL_SKIN: SkinType[] = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];

export const BEAUTY_CATALOG: BeautyCatalogItem[] = [
  // --- Soin visage : nettoyants ---
  { id: "cerave-nettoyant-hydratant", brand: "CeraVe", product: "Nettoyant Hydratant", category: "nettoyant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 9000, skinTypes: ["Sèche", "Sensible", "Normale"], tags: ["doux", "sans savon"] },
  { id: "cerave-gel-moussant", brand: "CeraVe", product: "Gel Moussant Nettoyant", category: "nettoyant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 9500, skinTypes: ["Mixte", "Mixte à grasse", "Grasse"], tags: ["purifiant"] },
  { id: "lrp-effaclar-gel-moussant", brand: "La Roche-Posay", product: "Effaclar Gel Moussant Purifiant", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7000, priceMaxFcfa: 11000, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["anti-imperfections"] },
  { id: "bioderma-sensibio-h2o", brand: "Bioderma", product: "Sensibio H2O, eau micellaire", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible", "Sèche", "Normale"], tags: ["démaquillant", "sans rinçage"] },
  { id: "bioderma-sebium-moussant", brand: "Bioderma", product: "Sébium Gel Moussant", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7000, priceMaxFcfa: 10500, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["régulateur de sébum"] },
  { id: "cetaphil-lotion-nettoyante", brand: "Cetaphil", product: "Lotion Nettoyante Douce", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 5500, priceMaxFcfa: 8500, skinTypes: ALL_SKIN, tags: ["budget accessible", "sans parfum"] },

  // --- Soin visage : hydratants ---
  { id: "cerave-creme-hydratante", brand: "CeraVe", product: "Crème Hydratante Visage", category: "hydratant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 8000, priceMaxFcfa: 12000, skinTypes: ["Sèche", "Normale", "Sensible"], tags: ["céramides"] },
  { id: "lrp-toleriane-fluide", brand: "La Roche-Posay", product: "Toleriane Fluide Hydratant", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 8500, priceMaxFcfa: 13000, skinTypes: ["Sensible", "Mixte"], tags: ["apaisant", "non comédogène"] },
  { id: "avene-creme-hydratante-mixte", brand: "Avène", product: "Crème Hydratante Peau Mixte", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7500, priceMaxFcfa: 12000, skinTypes: ["Mixte"], tags: ["légère", "eau thermale"] },
  { id: "eucerin-urearepair", brand: "Eucerin", product: "UreaRepair Crème Réparatrice", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 8000, priceMaxFcfa: 12500, skinTypes: ["Sèche"], tags: ["très sèche", "urée"] },
  { id: "cetaphil-creme-hydratante", brand: "Cetaphil", product: "Crème Hydratante", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 9500, skinTypes: ALL_SKIN, tags: ["budget accessible"] },
  { id: "topicrem-hydratant", brand: "Topicrem", product: "Crème Hydratante Visage & Corps", category: "hydratant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ["Sèche", "Normale"], tags: ["budget accessible"] },
  { id: "nivea-creme-intense", brand: "Nivea", product: "Crème Soin Intense", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 2500, priceMaxFcfa: 4500, skinTypes: ["Sèche", "Normale"], tags: ["budget serré", "grand classique"] },

  // --- Soin visage : sérums ---
  { id: "cerave-serum-hyaluronique", brand: "CeraVe", product: "Sérum Hydratant Acide Hyaluronique", category: "serum", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 14000, skinTypes: ["Sèche", "Normale", "Mixte"], tags: ["hydratation profonde"] },
  { id: "cerave-serum-retinol", brand: "CeraVe", product: "Sérum Rétinol Anti-Marques", category: "serum", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 10000, priceMaxFcfa: 15000, skinTypes: ["Mixte", "Mixte à grasse", "Normale"], tags: ["anti-tache", "nuit"] },
  { id: "lrp-effaclar-duo", brand: "La Roche-Posay", product: "Effaclar Duo+ Anti-Imperfections", category: "serum", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9500, priceMaxFcfa: 14500, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["anti-imperfections"] },

  // --- Soin visage : SPF ---
  { id: "cerave-spf50", brand: "CeraVe", product: "Crème Hydratante SPF50", category: "spf", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 13500, skinTypes: ALL_SKIN, tags: ["écran solaire", "quotidien"] },
  { id: "lrp-anthelios-spf50", brand: "La Roche-Posay", product: "Anthelios Fluide SPF50+", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 10000, priceMaxFcfa: 15000, skinTypes: ALL_SKIN, tags: ["écran solaire", "haute protection"] },
  { id: "bioderma-photoderm-spf50", brand: "Bioderma", product: "Photoderm Max SPF50+", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9500, priceMaxFcfa: 14000, skinTypes: ALL_SKIN, tags: ["écran solaire"] },
  { id: "eucerin-oil-control-spf30", brand: "Eucerin", product: "Oil Control Gel-Crème SPF30", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 13000, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["écran solaire", "non gras"] },

  // --- Soin visage : traitements ciblés ---
  { id: "bioderma-cicabio-creme", brand: "Bioderma", product: "Cicabio Crème Réparatrice", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible", "Sèche"], tags: ["apaisant", "réparateur"] },
  { id: "avene-cicalfate-plus", brand: "Avène", product: "Cicalfate+ Crème Réparatrice", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible"], tags: ["apaisant", "réparateur"] },
  { id: "avene-eau-thermale", brand: "Avène", product: "Eau Thermale Spray", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ["Sensible"], tags: ["apaisant"] },

  // --- Maquillage ---
  { id: "maybelline-fit-me-fdt", brand: "Maybelline", product: "Fit Me, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj), livraison Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["quotidien", "budget accessible"] },
  { id: "maybelline-colossal-mascara", brand: "Maybelline", product: "Colossal, mascara", category: "maquillage", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj), livraison Cotonou", priceMinFcfa: 4000, priceMaxFcfa: 6500, skinTypes: ALL_SKIN, tags: ["quotidien"] },
  { id: "nyx-soft-matte-lip-cream", brand: "NYX Professional Makeup", product: "Soft Matte Lip Cream", category: "maquillage", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj), livraison Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ALL_SKIN, tags: ["couleur marquée"] },
  { id: "fenty-pro-filtr-fdt", brand: "Fenty Beauty", product: "Pro Filt'r, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 18000, priceMaxFcfa: 28000, skinTypes: ALL_SKIN, tags: ["large gamme de teintes", "peaux foncées"] },
  { id: "mac-studio-fix-poudre", brand: "MAC Cosmetics", product: "Studio Fix, poudre compacte", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 20000, priceMaxFcfa: 30000, skinTypes: ALL_SKIN, tags: ["longue tenue", "soirée"] },
  { id: "loreal-infaillible-fdt", brand: "L'Oréal Paris", product: "Infaillible, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj), livraison Cotonou", priceMinFcfa: 8000, priceMaxFcfa: 13000, skinTypes: ALL_SKIN, tags: ["longue tenue"] },

  // --- Cheveux ---
  { id: "sheamoisture-masque-karite", brand: "Shea Moisture", product: "Masque Karité & Figue de Barbarie", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 8000, priceMaxFcfa: 13000, skinTypes: ALL_SKIN, tags: ["cheveux texturés", "hydratation profonde"] },
  { id: "cantu-creme-coiffante", brand: "Cantu", product: "Crème Coiffante Karité", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["cheveux bouclés et crépus", "coiffage"] },
  { id: "mielle-huile-romarin", brand: "Mielle Organics", product: "Huile de Romarin, soin du cuir chevelu", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 7000, priceMaxFcfa: 11000, skinTypes: ALL_SKIN, tags: ["cuir chevelu", "pousse"] },
  { id: "darkandlovely-apres-shampoing", brand: "Dark and Lovely", product: "Après-Shampoing Nourrissant", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 4000, priceMaxFcfa: 7000, skinTypes: ALL_SKIN, tags: ["cheveux texturés", "budget accessible"] },
  { id: "huile-coco-vierge-locale", brand: "Marché local", product: "Huile de coco vierge", category: "cheveux", origin: "cotonou", whereToFind: "marché Dantokpa ou boutiques de produits naturels, Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3500, skinTypes: ALL_SKIN, tags: ["naturel", "budget serré"] },
  { id: "beurre-karite-brut-local", brand: "Marché local", product: "Beurre de karité brut", category: "cheveux", origin: "cotonou", whereToFind: "marché Dantokpa ou boutiques de produits naturels, Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3000, skinTypes: ALL_SKIN, tags: ["naturel", "budget serré"] },

  // --- Ongles ---
  { id: "opi-vernis", brand: "OPI", product: "Vernis à ongles", category: "ongles", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj) ou boutiques de cosmétiques importés", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["longue tenue"] },
  { id: "essie-vernis", brand: "Essie", product: "Vernis à ongles", category: "ongles", origin: "internationale", whereToFind: "Jumia Bénin (jumia.bj) ou boutiques de cosmétiques importés", priceMinFcfa: 5500, priceMaxFcfa: 9000, skinTypes: ALL_SKIN, tags: ["large choix de teintes"] },
  { id: "creme-cuticules-generique", brand: "Parapharmacie locale", product: "Crème pour cuticules", category: "ongles", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 2500, priceMaxFcfa: 5000, skinTypes: ALL_SKIN, tags: ["entretien", "budget accessible"] },
];
