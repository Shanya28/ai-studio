/**
 * Catalogue curé à la main, courant 2026. Chaque marque est réelle et son origine reflète
 * ce qui a été vérifié par recherche, pas une supposition :
 * - "cotonou" : marque confirmée en vente à Cotonou (ex. Labotê Cosmétiques, Ménontin, qui
 *   annonce elle-même vendre CeraVe et Topicrem parmi plus de 20 marques de parapharmacie),
 *   ou marque de parapharmacie standard largement distribuée dans le réseau des pharmacies
 *   d'Afrique de l'Ouest (La Roche-Posay, Bioderma, Avène, Eucerin, Cetaphil, Nivea).
 * - "internationale" : marque réelle et notoire, sans confirmation d'un point de vente
 *   physique à Cotonou au moment de la curation ; achat réaliste via une boutique de
 *   cosmétiques importés (Akpakpa, Ganhi) ou une commande en ligne livrée à Cotonou, jamais
 *   présentée comme trouvable en pharmacie locale. Note corrigée après vérification :
 *   jumia.bj redirige vers la page corporate de Jumia Group, ce n'est pas une vraie boutique
 *   active au Bénin — ne jamais l'utiliser comme point de vente dans whereToFind.
 * Les prix sont des fourchettes RÉALISTES pour le marché ouest-africain (estimations, PAS
 * vérifiées contre un vrai prix affiché en boutique à Cotonou), à revalider périodiquement :
 * ce sont des ordres de grandeur pour calculer un budget total plausible, pas des prix exacts.
 *
 * `url`, quand renseigné, pointe vers une vraie page dont le code HTTP a été vérifié (curl +
 * navigateur réel, certains sites renvoient un faux 403 à curl via anti-bot mais chargent
 * bien en navigateur) : fiche produit officielle si trouvée, sinon la catégorie ou la marque
 * elle-même. Jamais une URL devinée de mémoire. Absent plutôt qu'inventé pour les articles
 * purement locaux (marché, boutique sans site) — pas de lien vaut mieux qu'un lien qui n'existe pas.
 *
 * Catégories "levres"/"dents"/"corps" ajoutées lors d'une deuxième curation : certains
 * `whereToFind` pointent vers de vraies boutiques de Cotonou trouvées via des comptes TikTok
 * actifs (Munira Cosmetics, Scents Imperio, Tatavernis 229, Keyla Beauty) plutôt qu'un site
 * web classique — moins stables qu'un site de marque officielle (coordonnées susceptibles de
 * changer), mais réelles, vérifiées au moment de la curation, pas inventées. Une boutique
 * trouvée pendant cette recherche et vendant des laits éclaircissants a été volontairement
 * écartée : Beauty Studio ne recommande pas de produits éclaircissants (voir CLAUDE.md,
 * conseil et organisation uniquement, jamais un sujet dermatologiquement sensible non maîtrisé).
 */

export type BeautyCategory = "nettoyant" | "hydratant" | "serum" | "spf" | "traitement" | "maquillage" | "cheveux" | "ongles" | "levres" | "dents" | "corps";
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
  url?: string;
}

const ALL_SKIN: SkinType[] = ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"];

export const BEAUTY_CATALOG: BeautyCatalogItem[] = [
  // --- Soin visage : nettoyants ---
  { id: "cerave-nettoyant-hydratant", brand: "CeraVe", product: "Nettoyant Hydratant", category: "nettoyant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 9000, skinTypes: ["Sèche", "Sensible", "Normale"], tags: ["doux", "sans savon"], url: "https://www.cerave.fr/nos-produits/nettoyants/nettoyants-visage" },
  { id: "cerave-gel-moussant", brand: "CeraVe", product: "Gel Moussant Nettoyant", category: "nettoyant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 9500, skinTypes: ["Mixte", "Mixte à grasse", "Grasse"], tags: ["purifiant"], url: "https://www.cerave.fr/nos-produits/nettoyants/nettoyants-visage" },
  { id: "lrp-effaclar-gel-moussant", brand: "La Roche-Posay", product: "Effaclar Gel Moussant Purifiant", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7000, priceMaxFcfa: 11000, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["anti-imperfections"], url: "https://www.laroche-posay.fr/gammes/visage/effaclar" },
  { id: "bioderma-sensibio-h2o", brand: "Bioderma", product: "Sensibio H2O, eau micellaire", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible", "Sèche", "Normale"], tags: ["démaquillant", "sans rinçage"], url: "https://www.bioderma.fr/c/tous-les-produits/soin-visage" },
  { id: "bioderma-sebium-moussant", brand: "Bioderma", product: "Sébium Gel Moussant", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7000, priceMaxFcfa: 10500, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["régulateur de sébum"], url: "https://www.bioderma.fr/c/tous-les-produits/sebium" },
  { id: "cetaphil-lotion-nettoyante", brand: "Cetaphil", product: "Lotion Nettoyante Douce", category: "nettoyant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 5500, priceMaxFcfa: 8500, skinTypes: ALL_SKIN, tags: ["budget accessible", "sans parfum"], url: "https://www.cetaphil.fr/cat%C3%A9gorie-de-produit/nettoyants-visage%E2%80%8B/lotion-nettoyante/3499320014236_FR.html" },

  // --- Soin visage : hydratants ---
  { id: "cerave-creme-hydratante", brand: "CeraVe", product: "Crème Hydratante Visage", category: "hydratant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 8000, priceMaxFcfa: 12000, skinTypes: ["Sèche", "Normale", "Sensible"], tags: ["céramides"], url: "https://www.cerave.fr/nos-produits/hydratants/hydratants-visage" },
  { id: "lrp-toleriane-fluide", brand: "La Roche-Posay", product: "Toleriane Fluide Hydratant", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 8500, priceMaxFcfa: 13000, skinTypes: ["Sensible", "Mixte"], tags: ["apaisant", "non comédogène"], url: "https://www.laroche-posay.fr/gammes/visage/toleriane" },
  { id: "avene-creme-hydratante-mixte", brand: "Avène", product: "Crème Hydratante Peau Mixte", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 7500, priceMaxFcfa: 12000, skinTypes: ["Mixte"], tags: ["légère", "eau thermale"], url: "https://www.eau-thermale-avene.fr/a/peau-mixte" },
  { id: "eucerin-urearepair", brand: "Eucerin", product: "UreaRepair Crème Réparatrice", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 8000, priceMaxFcfa: 12500, skinTypes: ["Sèche"], tags: ["très sèche", "urée"], url: "https://www.eucerin.fr/nos-produits/eucerin-uree/creme-30-pourcent-uree" },
  { id: "cetaphil-creme-hydratante", brand: "Cetaphil", product: "Crème Hydratante", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 9500, skinTypes: ALL_SKIN, tags: ["budget accessible"], url: "https://www.cetaphil.fr/cat%C3%A9gorie-de-produit/soins-du-visage/cr%C3%A8me-hydratante/3499320014198_FR.html" },
  { id: "topicrem-hydratant", brand: "Topicrem", product: "Crème Hydratante Visage & Corps", category: "hydratant", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ["Sèche", "Normale"], tags: ["budget accessible"], url: "https://fr.topicrem.com/en/pages/hydra-plus" },
  { id: "nivea-creme-intense", brand: "Nivea", product: "Crème Soin Intense", category: "hydratant", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 2500, priceMaxFcfa: 4500, skinTypes: ["Sèche", "Normale"], tags: ["budget serré", "grand classique"], url: "https://www.nivea.fr/produits/nivea-creme-400636900040.html" },

  // --- Soin visage : sérums ---
  { id: "cerave-serum-hyaluronique", brand: "CeraVe", product: "Sérum Hydratant Acide Hyaluronique", category: "serum", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 14000, skinTypes: ["Sèche", "Normale", "Mixte"], tags: ["hydratation profonde"], url: "https://www.cerave.fr/nos-produits/hydratants/hydratants-visage" },
  { id: "cerave-serum-retinol", brand: "CeraVe", product: "Sérum Rétinol Anti-Marques", category: "serum", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 10000, priceMaxFcfa: 15000, skinTypes: ["Mixte", "Mixte à grasse", "Normale"], tags: ["anti-tache", "nuit"], url: "https://www.cerave.fr/nos-produits/serums/serum-retinol-anti-marques" },
  { id: "lrp-effaclar-duo", brand: "La Roche-Posay", product: "Effaclar Duo+ Anti-Imperfections", category: "serum", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9500, priceMaxFcfa: 14500, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["anti-imperfections"], url: "https://www.laroche-posay.fr/produits/visage/routine-anti-imperfections-effaclar-anthelios/LRP_DUO-M-20.html" },

  // --- Soin visage : SPF ---
  { id: "cerave-spf50", brand: "CeraVe", product: "Crème Hydratante SPF50", category: "spf", origin: "cotonou", whereToFind: "Labotê Cosmétiques, Ménontin, Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 13500, skinTypes: ALL_SKIN, tags: ["écran solaire", "quotidien"], url: "https://www.cerave.fr/nos-produits/soins-solaires" },
  { id: "lrp-anthelios-spf50", brand: "La Roche-Posay", product: "Anthelios Fluide SPF50+", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 10000, priceMaxFcfa: 15000, skinTypes: ALL_SKIN, tags: ["écran solaire", "haute protection"], url: "https://www.laroche-posay.fr" },
  { id: "bioderma-photoderm-spf50", brand: "Bioderma", product: "Photoderm Max SPF50+", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9500, priceMaxFcfa: 14000, skinTypes: ALL_SKIN, tags: ["écran solaire"], url: "https://www.bioderma.fr/c/tous-les-produits/soin-visage" },
  { id: "eucerin-oil-control-spf30", brand: "Eucerin", product: "Oil Control Gel-Crème SPF30", category: "spf", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 9000, priceMaxFcfa: 13000, skinTypes: ["Mixte à grasse", "Grasse"], tags: ["écran solaire", "non gras"], url: "https://www.eucerin.fr/nos-produits" },

  // --- Soin visage : traitements ciblés ---
  { id: "bioderma-cicabio-creme", brand: "Bioderma", product: "Cicabio Crème Réparatrice", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible", "Sèche"], tags: ["apaisant", "réparateur"], url: "https://bioderma.fr/nos-produits/soin-cible-occasionnel" },
  { id: "avene-cicalfate-plus", brand: "Avène", product: "Cicalfate+ Crème Réparatrice", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6500, priceMaxFcfa: 10000, skinTypes: ["Sensible"], tags: ["apaisant", "réparateur"], url: "https://www.eau-thermale-avene.fr/gamme/cicalfate" },
  { id: "avene-eau-thermale", brand: "Avène", product: "Eau Thermale Spray", category: "traitement", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ["Sensible"], tags: ["apaisant"], url: "https://www.eau-thermale-avene.fr/" },

  // --- Maquillage ---
  { id: "maybelline-fit-me-fdt", brand: "Maybelline", product: "Fit Me, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["quotidien", "budget accessible"], url: "https://www.maybelline.com/face-makeup/foundation-makeup/fit-me-matte-poreless-foundation" },
  { id: "maybelline-colossal-mascara", brand: "Maybelline", product: "Colossal, mascara", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 4000, priceMaxFcfa: 6500, skinTypes: ALL_SKIN, tags: ["quotidien"], url: "https://www.maybelline.com/eye-makeup/mascara/volum-express-the-colossal-washable-mascara" },
  { id: "nyx-soft-matte-lip-cream", brand: "NYX Professional Makeup", product: "Soft Matte Lip Cream", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ALL_SKIN, tags: ["couleur marquée"], url: "https://www.nyxcosmetics.com/lip/lipstick/soft-matte-lip-cream/NYX_007.html" },
  { id: "fenty-pro-filtr-fdt", brand: "Fenty Beauty", product: "Pro Filt'r, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 18000, priceMaxFcfa: 28000, skinTypes: ALL_SKIN, tags: ["large gamme de teintes", "peaux foncées"], url: "https://fentybeauty.com/products/pro-filtr-soft-matte-longwear-foundation-240" },
  { id: "mac-studio-fix-poudre", brand: "MAC Cosmetics", product: "Studio Fix, poudre compacte", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 20000, priceMaxFcfa: 30000, skinTypes: ALL_SKIN, tags: ["longue tenue", "soirée"], url: "https://www.maccosmetics.com/" },
  { id: "loreal-infaillible-fdt", brand: "L'Oréal Paris", product: "Infaillible, fond de teint", category: "maquillage", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 8000, priceMaxFcfa: 13000, skinTypes: ALL_SKIN, tags: ["longue tenue"], url: "https://www.loreal-paris.fr/maquillage/teint/fond-de-teint/infaillible-32h-fond-de-teint-fluide/OAP6866.html" },

  // --- Cheveux ---
  { id: "sheamoisture-masque-karite", brand: "Shea Moisture", product: "Masque Karité & Figue de Barbarie", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 8000, priceMaxFcfa: 13000, skinTypes: ALL_SKIN, tags: ["cheveux texturés", "hydratation profonde"], url: "https://www.sheamoisture.com/us/en/hair-products/hair-masque.html" },
  { id: "cantu-creme-coiffante", brand: "Cantu", product: "Crème Coiffante Karité", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["cheveux bouclés et crépus", "coiffage"], url: "https://www.cantubeauty.com/" },
  { id: "mielle-huile-romarin", brand: "Mielle Organics", product: "Huile de Romarin, soin du cuir chevelu", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 7000, priceMaxFcfa: 11000, skinTypes: ALL_SKIN, tags: ["cuir chevelu", "pousse"], url: "https://mielleorganics.com/products/rosemary-mint-oil" },
  { id: "darkandlovely-apres-shampoing", brand: "Dark and Lovely", product: "Après-Shampoing Nourrissant", category: "cheveux", origin: "internationale", whereToFind: "boutiques de cosmétiques importés (Akpakpa, Ganhi) ou JomionStore", priceMinFcfa: 4000, priceMaxFcfa: 7000, skinTypes: ALL_SKIN, tags: ["cheveux texturés", "budget accessible"], url: "https://africa.darkandlovely.com/" },
  { id: "huile-coco-vierge-locale", brand: "Marché local", product: "Huile de coco vierge", category: "cheveux", origin: "cotonou", whereToFind: "marché Dantokpa ou boutiques de produits naturels, Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3500, skinTypes: ALL_SKIN, tags: ["naturel", "budget serré"] },
  { id: "beurre-karite-brut-local", brand: "Marché local", product: "Beurre de karité brut", category: "cheveux", origin: "cotonou", whereToFind: "marché Dantokpa ou boutiques de produits naturels, Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3000, skinTypes: ALL_SKIN, tags: ["naturel", "budget serré"] },
  { id: "mizani-keylabeauty-cotonou", brand: "Mizani", product: "Soin capillaire (gamme professionnelle)", category: "cheveux", origin: "cotonou", whereToFind: "Keyla Beauty, Cotonou (repéré via TikTok, boutique active)", priceMinFcfa: 7000, priceMaxFcfa: 13000, skinTypes: ALL_SKIN, tags: ["cheveux texturés", "gamme salon"] },

  // --- Ongles ---
  { id: "opi-vernis", brand: "OPI", product: "Vernis à ongles", category: "ongles", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 6000, priceMaxFcfa: 10000, skinTypes: ALL_SKIN, tags: ["longue tenue"], url: "https://www.opi.com/" },
  { id: "essie-vernis", brand: "Essie", product: "Vernis à ongles", category: "ongles", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 5500, priceMaxFcfa: 9000, skinTypes: ALL_SKIN, tags: ["large choix de teintes"], url: "https://www.essie.com/nail-polish" },
  { id: "creme-cuticules-generique", brand: "Parapharmacie locale", product: "Crème pour cuticules", category: "ongles", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 2500, priceMaxFcfa: 5000, skinTypes: ALL_SKIN, tags: ["entretien", "budget accessible"] },

  // --- Lèvres ---
  { id: "lrp-cicaplast-levres", brand: "La Roche-Posay", product: "Cicaplast Lèvres Barrier Baume Réparateur", category: "levres", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 6000, priceMaxFcfa: 9500, skinTypes: ALL_SKIN, tags: ["lèvres gercées", "réparateur"], url: "https://www.laroche-posay.fr/produits/visage/contours-yeux-et-soin-levres" },
  { id: "avene-soin-levres", brand: "Avène", product: "Soin à Lèvres", category: "levres", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 5000, priceMaxFcfa: 8000, skinTypes: ["Sensible"], tags: ["apaisant"], url: "https://www.eau-thermale-avene.fr/toutes-les-familles/soins-visage/soins-levres" },
  { id: "carmex-baume-levres", brand: "Carmex", product: "Baume à Lèvres Hydratant", category: "levres", origin: "internationale", whereToFind: "boutiques de cosmétiques importés à Cotonou ou commande en ligne", priceMinFcfa: 3000, priceMaxFcfa: 5000, skinTypes: ALL_SKIN, tags: ["budget accessible", "classique"], url: "https://www.pharmaciedesdrakkars.com/carmex-classic-baume-levres-hydratant" },
  { id: "vaseline-baume-levres", brand: "Vaseline", product: "Baume à Lèvres", category: "levres", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3000, skinTypes: ALL_SKIN, tags: ["budget serré", "grand classique"] },

  // --- Dents ---
  { id: "sensodyne-dents-sensibles", brand: "Sensodyne", product: "Dentifrice Sensibilité & Gencives", category: "dents", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 3000, priceMaxFcfa: 5500, skinTypes: ALL_SKIN, tags: ["dents sensibles", "recommandé par les dentistes"], url: "https://www.sensodyne.fr/produits/dentifrices/traitement-sensibilite.html" },
  { id: "colgate-protection-caries", brand: "Colgate", product: "Dentifrice Protection Caries", category: "dents", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3000, skinTypes: ALL_SKIN, tags: ["budget accessible", "fluor"], url: "https://colgate.com/en-us/products/cavity-prevention-toothpaste" },
  { id: "fil-dentaire-generique", brand: "Parapharmacie locale", product: "Fil dentaire", category: "dents", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 1000, priceMaxFcfa: 2500, skinTypes: ALL_SKIN, tags: ["budget accessible", "quotidien"] },

  // --- Corps ---
  { id: "nivea-lait-corps-douche", brand: "Nivea", product: "Lait Corps Sous la Douche, Peaux Très Sèches", category: "corps", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 3000, priceMaxFcfa: 5500, skinTypes: ["Sèche", "Normale"], tags: ["budget accessible", "gain de temps"], url: "https://www.nivea.fr/produits/lait-corps-sous-la-douche-nourrissant-peaux-tres-s%C3%A8ches-40058087520580040.html" },
  { id: "dove-savon-corps", brand: "Dove", product: "Savon Hydratant", category: "corps", origin: "cotonou", whereToFind: "pharmacies et supermarchés de Cotonou", priceMinFcfa: 1500, priceMaxFcfa: 3000, skinTypes: ALL_SKIN, tags: ["budget accessible", "quotidien"] },
  { id: "creme-mains-generique", brand: "Parapharmacie locale", product: "Crème Mains Réparatrice", category: "corps", origin: "cotonou", whereToFind: "pharmacies et parapharmacies de Cotonou", priceMinFcfa: 2000, priceMaxFcfa: 4000, skinTypes: ALL_SKIN, tags: ["mains sèches", "budget accessible"] },
  { id: "scentsimperio-parfum-cotonou", brand: "Scents Imperio", product: "Huile de parfum ou brume corps", category: "corps", origin: "cotonou", whereToFind: "Scents Imperio, quartier Agla, Cotonou (WhatsApp +229 51 60 03 33, repéré via TikTok, boutique active)", priceMinFcfa: 3000, priceMaxFcfa: 8000, skinTypes: ALL_SKIN, tags: ["parfum", "budget accessible"] },
];
