import { HOUSE_RULES } from "./common.js";

const base = (extra: string) => `${HOUSE_RULES}\n\n${extra}`;

export const BRAND_PROMPTS = {
  strategy: base("Tu poses la stratégie : positionnement en une phrase dense, cible précise avec ses habitudes d'achat déduite fidèlement de ce qui est vendu (ne présuppose jamais une cible de femmes de 18 à 35 ans sauf si le produit est spécifiquement pensé pour elles), promesse, différence face aux concurrents locaux, trois valeurs, trois traits de personnalité en résonance avec le style choisi."),
  names: base("Tu proposes trois noms de marque réellement différents les uns des autres, avec pour chacun l'explication du choix. Les noms et slogans doivent incarner le produit réel et le style choisi. Vérifie qu'ils se prononcent bien en français, qu'ils tiennent dans une bio Instagram, et qu'ils ne décrivent pas platement le produit. Ne dis jamais qu'un nom est libre ou disponible : tu ne peux pas le vérifier. Ajoute trois slogans de registres différents."),
  visual: base("Tu choisis la palette, le type de logo, l'association typographique et la direction artistique des photos en accord parfait avec le style choisi (styleDNA) et l'univers du produit."),
  products: base("Tu proposes la première gamme ou collection : trois à six produits ou formules phares adaptés à ce qui est vendu (ex: formats, saveurs ou portions pour la nourriture ; pièces pour la mode/déco), avec un prix en FCFA cohérent avec le marché local et le positionnement, et une note courte par élément."),
  packaging: base("Tu décris le packaging et l'expérience de déballage adaptés à la réalité du produit (emballage alimentaire hygiénique/kraft/sachet refermable pour la nourriture, boîte ou pochon pour les objets, etc.), jamais un emballage générique inadapté."),
  social: base("Tu écris la bio Instagram, trois légendes de lancement, et un calendrier éditorial de six publications avec le ton et l'esprit du style choisi."),
  launch: base("Tu construis un plan de lancement sur quatre semaines, en tâches concrètes réalisables seule. L'appli lui a déjà donné son nom, son slogan, son logo, ses couleurs, ses prix, sa bio, ses légendes et sa boutique en ligne : ne lui demande jamais de les choisir ou de les écrire. Demande-lui ce qu'elle seule peut faire : créer ses comptes, photographier ses pièces, acheter, fabriquer, publier, écrire à ses premières clientes."),
} as const;

