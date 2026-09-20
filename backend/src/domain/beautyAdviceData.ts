/**
 * Base de conseils curée à la main, courant 2026. Chaque entrée est une PARAPHRASE courte
 * d'un conseil publié par une marque dermo-cosmétique (contenu rédigé/validé par des
 * dermatologues) ou par un organisme professionnel réel, jamais une citation verbatim
 * longue (droit d'auteur), toujours avec l'URL exacte de la page source. À revalider
 * périodiquement : un lien mort fait perdre la garantie "source vérifiable".
 */

export type BeautyAdviceTopic = "nettoyage" | "hydratation" | "spf" | "acne" | "tache" | "sensibilite" | "cheveux" | "ongles" | "levres" | "dents" | "corps" | "self-care" | "parfum" | "rasage";
export type RoutineStep = "matin" | "soir" | "les-deux" | null;

export interface BeautyAdviceEntry {
  id: string;
  text: string;
  source: { name: string; url: string; credential: string };
  topic: BeautyAdviceTopic;
  skinTypes: string[];
  routineStep: RoutineStep;
  /** Vraie URL YouTube, vérifiée en HTTP et en navigateur (titre exact confirmé) au moment
      de la curation, jamais devinée. Absente pour la grande majorité des entrées : un lien
      vaut mieux qu'un id de vidéo inventé, qui pourrait pointer n'importe où. */
  videoUrl?: string;
}

const LRP_GUIDE_GRASSE = { name: "La Roche-Posay, guide peau grasse", url: "https://www.laroche-posay.be/fr-be/article/comment-nettoyer-et-prendre-soin-de-sa-peau-grasse", credential: "contenu de la marque, rubrique conseils dermatologiques" };
const LRP_EDITO_ACNE = { name: "La Roche-Posay, édito peau grasse et acné", url: "https://www.laroche-posay.fr/l-edito-peau/peau-grasse--a-tendance-acneique/plusieurs-types-d%E2%80%99acne--plusieurs-types-de-peaux-grasses/plusieurs-types-d-acne-plusieurs-types-de-peaux-grasses.html", credential: "contenu de la marque, rubrique conseils dermatologiques" };
const LRP_ROUTINE_IMPERFECTIONS = { name: "La Roche-Posay, routine anti-imperfections", url: "https://www.laroche-posay.fr/gammes/visage/effaclar/routine-anti-imperfections/LRP_Routine_Anti-imperfections.html", credential: "contenu de la marque, rubrique conseils dermatologiques" };
const CERAVE_HYPERSENSIBLE = { name: "CeraVe, peau hypersensible", url: "https://www.cerave.fr/conseils-d-experts/problematiques-cutanees/peau-sensible/peau-hypersensible", credential: "contenu de la marque, conseils d'experts" };
const CERAVE_SOINS_SENSIBLE = { name: "CeraVe, quels soins pour peau sensible", url: "https://www.cerave.fr/conseils-d-experts/problematiques-cutanees/peau-sensible/quels-soins-utiliser", credential: "contenu de la marque, conseils d'experts" };
const CERAVE_SENSIBLE_TYPE = { name: "CeraVe, peau sensible selon le type de peau", url: "https://www.cerave.fr/conseils-d-experts/problematiques-cutanees/peau-sensible/prendre-soin-de-sa-peau-sensible-selon-type-de-peau", credential: "contenu de la marque, conseils d'experts" };
const CERAVE_SPF_PEAU_FONCEE = { name: "CeraVe, crème solaire pour peau plus foncée", url: "https://www.cerave.be/fr-be/conseils-d-experts/barriere-cutanee/creme-solaire-peau-foncee", credential: "contenu de la marque, conseils d'experts" };
const CERAVE_DEF_MIXTE = { name: "CeraVe, définition de la peau mixte", url: "https://www.cerave.fr/conseils-d-experts/conseils-et-astuces/definition-peau-mixte", credential: "contenu de la marque, conseils d'experts" };
const BIODERMA_ESSENTIEL_SENSIBLE = { name: "Bioderma, l'essentiel de la peau sensible", url: "https://www.bioderma.fr/votre-peau/peau-sensible/lessentiel-de-la-peau-sensible", credential: "contenu de la marque, expertise dermatologique" };
const BIODERMA_NETTOYANT_SENSIBLE = { name: "Bioderma, nettoyant pour peau sensible", url: "https://www.bioderma.fr/votre-peau/nettoyer-demaquiller/nettoyer-sa-peau-sensible", credential: "contenu de la marque, expertise dermatologique" };
const BIODERMA_ROUTINE_MIXTE = { name: "Bioderma, routine peau mixte à grasse", url: "https://www.bioderma.fr/votre-peau/peau-mixte-grasse-acneique/votre-routine-peau-mixte-grasse", credential: "contenu de la marque, expertise dermatologique" };
const AVENE_PEAU_MIXTE = { name: "Avène, comprendre la peau mixte", url: "https://www.eau-thermale-avene.fr/a/peau-mixte", credential: "contenu de la marque, expertise dermatologique" };
const CETAPHIL_GUIDE = { name: "Cetaphil, guide peaux sèche grasse et mixte", url: "https://www.cetaphil.fr/conseils-de-soins-de-la-peau/your-guide-to-combination-dry-and-oily-skin.html", credential: "contenu de la marque, conseils de soins de la peau" };
const DERMATO_CA_ONGLES = { name: "Association canadienne de dermatologie, soins des ongles", url: "https://dermatologue.ca/patients-et-grand-public/maladies-et-affections/affections-des-ongles/informations-generales/", credential: "association professionnelle de dermatologues" };
const HAIRDEX_CHEVEUX_AFRO = { name: "Hairdex, dermatologue et cheveux afro", url: "https://www.hairdex.fr/blog/dermatologue-pour-cheveux-afro", credential: "article compilant des recommandations dermatologiques, dont la British Association of Dermatologists" };
const LRP_LEVRES_CHEILITES = { name: "La Roche-Posay, traiter les lèvres abîmées", url: "https://www.laroche-posay.fr/l-edito-peau/autres-conseils/conseils-et-tutoriels-de-maquillage/pour-combattre-les-cheilites--la-prevention-prime/levres-et-cheilites.html", credential: "contenu de la marque, avis de dermatologues" };
const AVENE_LEVRES = { name: "Avène, soins à lèvres", url: "https://www.eau-thermale-avene.fr/toutes-les-familles/soins-visage/soins-levres", credential: "contenu de la marque, expertise dermatologique" };
const ADF_HYGIENE_BUCCO = { name: "Association Dentaire Française, hygiène bucco-dentaire", url: "https://www.adf.asso.fr/fr/presse/fiches-pratiques/hygiene-bucco-dentaire", credential: "association professionnelle de dentistes" };
const AMELI_BROSSAGE = { name: "ameli.fr (Assurance Maladie), bien se brosser les dents", url: "https://www.ameli.fr/assure/sante/bons-gestes/quotidien/brosser-dents", credential: "source gouvernementale, Assurance Maladie" };
const UFSBD_VIDEO = { name: "UFSBD, tuto brossage \"BROS\"", url: "https://www.youtube.com/watch?v=spdFjMfWakk", credential: "Union Française pour la Santé Bucco-Dentaire, vidéo officielle" };
const FRAGRANCE_EDEN_LAYERING = { name: "Fragrance d'Eden, guide du layering", url: "https://www.fragrancededen.fr/post/layering-parfum-le-guide-du-d%C3%A9butant-par-fragrance-d-eden", credential: "boutique de parfumerie, guide pratique" };
const GILLETTE_PEAU_SENSIBLE = { name: "Gillette Venus, rasage peau sensible", url: "https://www.gillettevenus.fr/fr-fr/conseils-de-rasage/peau-sensible/rasage-de-la-peau-sensible/", credential: "contenu de la marque, conseils de rasage" };
const PHILIPS_EPILATION_SENSIBLE = { name: "Philips, guide épilation peaux sensibles", url: "https://www.philips.fr/c-e/conseils-beaute/epilation/methodes-epilation/guide-pour-lepilation-des-peaux-sensibles.html", credential: "contenu de la marque, guide beauté" };
const WASHDAY_VIDEO = { name: "Routine capillaire simple et rapide, débutante cheveux crépus", url: "https://www.youtube.com/watch?v=f6oY4Etx2tI", credential: "vidéo YouTube, tutoriel cheveux texturés" };

export const BEAUTY_ADVICE: BeautyAdviceEntry[] = [
  // --- Nettoyage ---
  { id: "lrp-nettoyant-sans-alcool", text: "Sur peau grasse, un nettoyant doux sans huile ni alcool évite de décaper la peau et de relancer la production de sébum en réaction.", source: LRP_GUIDE_GRASSE, topic: "nettoyage", skinTypes: ["Mixte à grasse", "Grasse"], routineStep: "les-deux" },
  { id: "bioderma-nettoyer-sensible", text: "Sur peau sensible, privilégier un nettoyant doux, sans savon, pour ne pas fragiliser davantage la barrière cutanée déjà réactive.", source: BIODERMA_NETTOYANT_SENSIBLE, topic: "nettoyage", skinTypes: ["Sensible"], routineStep: "les-deux" },
  { id: "bioderma-routine-mixte-nettoyage", text: "Sur peau mixte à grasse, la zone T (front, nez, menton) et le reste du visage n'ont pas les mêmes besoins : un nettoyage trop agressif partout aggrave les zones plus sèches.", source: BIODERMA_ROUTINE_MIXTE, topic: "nettoyage", skinTypes: ["Mixte", "Mixte à grasse"], routineStep: "les-deux" },
  { id: "cetaphil-nettoyage-types", text: "Adapter le nettoyant à son type de peau (sèche, grasse ou mixte) plutôt que d'utiliser le même produit partout est la base d'une routine qui tient dans la durée.", source: CETAPHIL_GUIDE, topic: "nettoyage", skinTypes: ["Sèche", "Grasse", "Mixte"], routineStep: "les-deux" },

  // --- Hydratation ---
  { id: "cerave-def-mixte-hydratation", text: "La peau mixte combine une zone T plus grasse et des joues plus sèches ou normales : elle a besoin d'un hydratant qui n'aggrave ni l'une ni l'autre zone.", source: CERAVE_DEF_MIXTE, topic: "hydratation", skinTypes: ["Mixte"], routineStep: "les-deux" },
  { id: "avene-peau-mixte-hydratation", text: "Sur peau mixte, un soin hydratant léger et non comédogène convient mieux qu'une crème riche qui favoriserait les brillances sur la zone T.", source: AVENE_PEAU_MIXTE, topic: "hydratation", skinTypes: ["Mixte"], routineStep: "matin" },
  { id: "cerave-sensible-hydratation-cicles", text: "Pour une peau sensible, mieux vaut miser sur des ingrédients apaisants comme les céramides, la niacinamide ou l'acide hyaluronique plutôt que sur des actifs puissants.", source: CERAVE_SOINS_SENSIBLE, topic: "hydratation", skinTypes: ["Sensible"], routineStep: "les-deux" },

  // --- SPF ---
  { id: "lrp-soleil-faux-ami-acne", text: "Le soleil peut sembler améliorer une peau à imperfections en la bronzant, mais il épaissit l'épiderme et augmente la production de sébum, ce qui aggrave le problème à moyen terme.", source: LRP_EDITO_ACNE, topic: "spf", skinTypes: ["Mixte à grasse", "Grasse"], routineStep: "matin" },
  { id: "cerave-spf-peau-foncee-min25", text: "Toutes les carnations, y compris les peaux plus foncées, ont besoin d'une protection solaire large spectre d'indice 25 minimum au quotidien, pas seulement en cas d'exposition prolongée.", source: CERAVE_SPF_PEAU_FONCEE, topic: "spf", skinTypes: ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"], routineStep: "matin" },
  { id: "cerave-spf-mineral-sensible", text: "Sur peau sensible, un écran solaire minéral (oxyde de zinc ou de titane) protège efficacement tout en limitant le risque d'irritation par rapport à certains filtres chimiques.", source: CERAVE_SPF_PEAU_FONCEE, topic: "spf", skinTypes: ["Sensible"], routineStep: "matin" },

  // --- Acné / imperfections ---
  { id: "lrp-ne-pas-toucher", text: "Toucher ou presser les imperfections favorise l'inflammation et augmente le risque de marques résiduelles : mieux vaut laisser agir les soins ciblés.", source: LRP_EDITO_ACNE, topic: "acne", skinTypes: ["Mixte à grasse", "Grasse"], routineStep: "les-deux" },
  { id: "lrp-acne-mixte-frequente", text: "Près de 60% des peaux à imperfections présentent une acné mixte, qui combine plusieurs mécanismes à la fois : un seul produit miracle a rarement une action complète.", source: LRP_EDITO_ACNE, topic: "acne", skinTypes: ["Mixte à grasse", "Grasse"], routineStep: null },
  { id: "lrp-seborégulateur-indispensable", text: "Dans une routine anti-imperfections, un soin séborégulateur ciblé reste indispensable en complément du nettoyage, pas à la place.", source: LRP_ROUTINE_IMPERFECTIONS, topic: "acne", skinTypes: ["Mixte à grasse", "Grasse"], routineStep: "soir" },

  // --- Sensibilité ---
  { id: "cerave-facteurs-declenchants", text: "Une peau sensible réagit souvent à des déclencheurs précis (météo, produit, stress) : les identifier aide à adapter sa routine plutôt qu'à multiplier les produits.", source: CERAVE_HYPERSENSIBLE, topic: "sensibilite", skinTypes: ["Sensible"], routineStep: "les-deux" },
  { id: "cerave-consulter-si-persiste", text: "Si les rougeurs, tiraillements ou réactions persistent malgré une routine douce, l'avis d'un dermatologue reste la meilleure étape suivante, plutôt que d'empiler de nouveaux soins.", source: CERAVE_SENSIBLE_TYPE, topic: "sensibilite", skinTypes: ["Sensible"], routineStep: null },
  { id: "bioderma-identifier-facteurs", text: "Pour une peau sensible ou réactive, un dermatologue peut aider à identifier ce qui déclenche ou aggrave les réactions, une étape difficile à faire seule par élimination.", source: BIODERMA_ESSENTIEL_SENSIBLE, topic: "sensibilite", skinTypes: ["Sensible"], routineStep: null },
  { id: "bioderma-cicabio-reparateur", text: "Sur une peau sensibilisée ou irritée, un soin réparateur ciblé (type Cicabio) aide à apaiser avant de réintroduire progressivement d'autres actifs.", source: BIODERMA_ESSENTIEL_SENSIBLE, topic: "sensibilite", skinTypes: ["Sensible"], routineStep: "soir" },

  // --- Taches / hyperpigmentation ---
  { id: "cerave-retinol-nuit-tache", text: "Un actif comme le rétinol pour atténuer les marques s'utilise le soir, jamais le matin sans protection solaire, sous peine d'aggraver l'hyperpigmentation.", source: CERAVE_SOINS_SENSIBLE, topic: "tache", skinTypes: ["Mixte", "Normale"], routineStep: "soir" },
  { id: "cerave-spf-anti-tache", text: "Un écran solaire quotidien est la condition numéro un pour qu'un soin anti-tache fonctionne : sans lui, les nouvelles marques se reforment aussi vite qu'on traite les anciennes.", source: CERAVE_SPF_PEAU_FONCEE, topic: "tache", skinTypes: ["Sèche", "Mixte", "Mixte à grasse", "Grasse", "Sensible", "Normale"], routineStep: "matin" },

  // --- Cheveux ---
  { id: "hairdex-hydratation-reguliere", text: "Le cuir chevelu et les longueurs des cheveux texturés ont besoin d'une hydratation régulière, y compris sous une coiffure protectrice, pas seulement au moment du lavage.", source: HAIRDEX_CHEVEUX_AFRO, topic: "cheveux", skinTypes: [], routineStep: null },
  { id: "hairdex-apres-shampoing-longueurs", text: "Sur cheveux texturés, l'après-shampoing s'insiste surtout sur les longueurs et les pointes, les zones les plus anciennes et les plus fragiles de la fibre.", source: HAIRDEX_CHEVEUX_AFRO, topic: "cheveux", skinTypes: [], routineStep: null },
  { id: "hairdex-avant-coiffure-protectrice", text: "Avant une coiffure protectrice, un enchaînement shampoing doux puis après-shampoing nourrissant puis bain d'huile puis masque hydratant prépare mieux le cheveu qu'un lavage rapide.", source: HAIRDEX_CHEVEUX_AFRO, topic: "cheveux", skinTypes: [], routineStep: null },
  { id: "hairdex-demelage-peigne-large", text: "Pour démêler des cheveux texturés, un peigne à dents larges sur cheveux humides et assouplis par un soin limite bien plus la casse qu'un démêlage à sec.", source: HAIRDEX_CHEVEUX_AFRO, topic: "cheveux", skinTypes: [], routineStep: null },
  { id: "washday-routine-simple-debutante", text: "Pour un wash day simple : démêler avant le lavage, un shampoing doux, un après-shampoing qui insiste sur les longueurs, puis un coiffage sur cheveux encore humides.", source: WASHDAY_VIDEO, topic: "cheveux", skinTypes: [], routineStep: null, videoUrl: WASHDAY_VIDEO.url },

  // --- Ongles ---
  { id: "dermato-ca-ne-pas-ronger", text: "Ne pas se ronger les ongles ni retirer les cuticules, et hydrater régulièrement ongles et cuticules, protège la kératine sur la durée.", source: DERMATO_CA_ONGLES, topic: "ongles", skinTypes: [], routineStep: null },
  { id: "dermato-ca-coupe-lime", text: "Couper les ongles après la douche, quand ils sont plus souples, en coupe droite, puis limer sur ongles secs avec une lime en carton plutôt qu'en métal, plus douce pour la kératine.", source: DERMATO_CA_ONGLES, topic: "ongles", skinTypes: [], routineStep: null },
  { id: "dermato-ca-faux-ongles-risque", text: "La colle des faux ongles peut altérer la kératine, et la résine acrylique peut provoquer une inflammation du contour de l'ongle ou une mycose : à espacer plutôt qu'à enchaîner.", source: DERMATO_CA_ONGLES, topic: "ongles", skinTypes: [], routineStep: null },
  { id: "dermato-ca-consulter-ongles", text: "Un ongle qui se dédouble, s'épaissit ou change de couleur mérite l'avis d'un dermatologue plutôt qu'un simple soin cosmétique répété.", source: DERMATO_CA_ONGLES, topic: "ongles", skinTypes: [], routineStep: null },

  // --- Lèvres ---
  { id: "lrp-levres-hydrater-pas-lecher", text: "Se lécher les lèvres sèches les assèche encore plus : la salive s'évapore vite et laisse la peau plus tiraillée qu'avant, mieux vaut un baume adapté.", source: LRP_LEVRES_CHEILITES, topic: "levres", skinTypes: [], routineStep: null },
  { id: "lrp-levres-pas-exfolier", text: "Sur des lèvres gercées, éviter de retirer les peaux mortes soi-même : un baume cicatrisant appliqué régulièrement répare mieux qu'un gommage agressif.", source: LRP_LEVRES_CHEILITES, topic: "levres", skinTypes: [], routineStep: null },
  { id: "avene-levres-soin-quotidien", text: "Les lèvres n'ont pas de glande sébacée : elles ont besoin d'un vrai soin hydratant quotidien, pas seulement en cas de gerçure déjà installée.", source: AVENE_LEVRES, topic: "levres", skinTypes: [], routineStep: null },

  // --- Dents ---
  { id: "adf-brossage-2min-2fois", text: "Une bonne hygiène bucco-dentaire, c'est un brossage deux à trois fois par jour, dentifrice fluoré, après le petit-déjeuner et avant le coucher au minimum.", source: ADF_HYGIENE_BUCCO, topic: "dents", skinTypes: [], routineStep: "les-deux" },
  { id: "ameli-brossage-2minutes", text: "Un brossage efficace dure environ deux minutes, soit à peu près trente secondes par quadrant de la bouche, pas juste un coup rapide.", source: AMELI_BROSSAGE, topic: "dents", skinTypes: [], routineStep: "les-deux", videoUrl: UFSBD_VIDEO.url },
  { id: "ufsbd-technique-bass", text: "La technique recommandée incline la brosse à 45° contre la gencive, avec de petits mouvements vibrants, plutôt qu'un aller-retour horizontal énergique qui use la gencive.", source: UFSBD_VIDEO, topic: "dents", skinTypes: [], routineStep: "les-deux", videoUrl: UFSBD_VIDEO.url },

  // --- Corps ---
  { id: "cetaphil-corps-apres-douche", text: "Le meilleur moment pour hydrater le corps est juste après la douche, quand la peau est encore légèrement humide : la crème retient mieux l'eau déjà présente.", source: CETAPHIL_GUIDE, topic: "corps", skinTypes: [], routineStep: null },
  { id: "cerave-corps-cicles-sec", text: "Sur les zones très sèches du corps (coudes, genoux, talons), une crème riche en céramides répare la barrière cutanée mieux qu'un simple lait parfumé.", source: CERAVE_SOINS_SENSIBLE, topic: "corps", skinTypes: [], routineStep: null },

  // --- Self-care / bien-être ---
  { id: "selfcare-rituel-hebdo", text: "Un vrai rituel bien-être hebdomadaire (bain, masque, moment sans écran) tient dans la durée quand il est court et régulier, pas long et occasionnel.", source: CETAPHIL_GUIDE, topic: "self-care", skinTypes: [], routineStep: null },

  // --- Parfum ---
  { id: "layering-deux-parfums-max", text: "Le layering consiste à superposer deux parfums maximum : au-delà, le risque de mélange confus augmente vite plutôt que de créer un vrai accord.", source: FRAGRANCE_EDEN_LAYERING, topic: "parfum", skinTypes: [], routineStep: null },
  { id: "layering-attendre-15min", text: "Ne jamais juger un layering à froid : les notes de tête dominent les premières minutes, il faut attendre quinze à vingt minutes avant de savoir si l'accord tient vraiment.", source: FRAGRANCE_EDEN_LAYERING, topic: "parfum", skinTypes: [], routineStep: null },

  // --- Rasage / épilation ---
  { id: "gillette-sens-du-poil", text: "Sur peau sensible, raser dans le sens de la pousse du poil, avec des gestes lents et peu de pression, réduit nettement les irritations par rapport à un rasage à contre-sens.", source: GILLETTE_PEAU_SENSIBLE, topic: "rasage", skinTypes: [], routineStep: null },
  { id: "philips-exfolier-avant", text: "Exfolier la peau 24 à 48 heures avant une épilation ou un rasage élimine les peaux mortes et limite le risque de poils incarnés, sans devoir frotter fort.", source: PHILIPS_EPILATION_SENSIBLE, topic: "rasage", skinTypes: [], routineStep: null },
];
