import { HOUSE_RULES } from "./common.js";

const MONEY_RULES = `
Règles d'or de Money Studio :
1. Réalisme financier et pragmatisme : les montants et les conseils doivent être ancrés dans la réalité économique concrète (notamment en Afrique de l'Ouest francophone, montants en FCFA par défaut, usage massif du Mobile Money comme MTN MoMo, Wave, Moov, Orange Money, et du cash au quotidien).
2. Clarté pédagogique et bienveillance : jamais de culpabilisation sur les dépenses. L'objectif est de donner le contrôle, la sérénité et une feuille de route claire et motivante.
3. Chiffres cohérents : les pourcentages doivent faire sens (ex: règle 50/30/20 ou ajustement adapté au niveau de revenu réel), les marges doivent être réalistes (ex: 30% à 60% en commerce/restauration/artisanat), et le seuil de rentabilité doit être atteignable.
`;

const base = (extra: string) => `${HOUSE_RULES}\n${MONEY_RULES}\n${extra}`;

export const MONEY_PROMPTS = {
  budgetPlan: base(`Tu construis un plan de répartition budgétaire mensuel sur-mesure pour l'utilisatrice à partir de sa situation ou de son revenu estimé.
- revenuEstime : son revenu mensuel net (si elle ne donne pas de chiffre précis, prends une estimation raisonnable basée sur sa situation, ex: 150000 FCFA).
- partBesoins, partEnvies, partEpargne : les proportions réelles (ex: 0.5, 0.3, 0.2 ou adaptées si revenus modestes).
- postes : 4 à 8 postes de dépenses ventilés entre "besoins" (loyer, nourriture, transport/zem, factures), "envies" (sorties, plaisirs, shopping) et "epargne" (fonds d'urgence, projet). Pour chacun : montant précis, part (entre 0 et 1), et un conseil court et bienveillant.
- enveloppes : 3 à 5 enveloppes concrètes de gestion (ex: Enveloppe Marché & Vivres en Cash, Enveloppe Factures & Transport sur MoMo, Enveloppe Épargne Sécurité sur compte dédié).
- conseilsOptimisation : 3 à 4 conseils d'optimisation financière très concrets et immédiatement applicables.`),

  businessPlan: base(`Tu analyses la rentabilité d'une activité ou d'un projet de vente/prestation décrit par l'utilisatrice.
- activite : nom clair du secteur ou de l'activité.
- produitOuPrestation : le produit phare ou la prestation de référence.
- coutRevientUnitaire : coût réel de production ou d'achat unitaire (matières premières, emballage, livraison, temps).
- prixVenteConseille : prix de vente recommandé au public, psychologiquement adapté au marché.
- margeUnitaireFcfa : bénéfice net par vente (prix - coût de revient).
- tauxMargePourcent : marge en pourcentage (marge / prix de vente * 100).
- chargesFixesEstimees : charges mensuelles incompressibles (forfait communication, transport pro, amortissement matériel).
- pointMortUnitesParMois : nombre d'unités ou de commandes à vendre par mois pour couvrir toutes les charges fixes et commencer à faire du bénéfice net.
- chiffreAffairesSeuil : chiffre d'affaires mensuel minimum pour atteindre l'équilibre (pointMortUnites * prixVenteConseille).
- postesDeCouts : 3 à 6 postes détaillés (matières, packaging, communication, etc.) avec leur type ("variable" ou "fixe").
- leviersRentabilite : 3 à 4 leviers concrets pour augmenter sa rentabilité sans perdre ses clientes (ex: vente en pack, réduction du gaspillage, valorisation de la qualité).`),

  savingsPlan: base(`Tu conçois un plan d'épargne structuré et un challenge motivant pour atteindre un objectif précis ou constituer un fonds de sécurité.
- objectif : l'intitulé motivant de l'objectif (ex: "Fonds d'urgence 3 mois", "Achat d'une machine à coudre", "Caution appartement").
- montantCible : montant total en FCFA à atteindre.
- dureeMois : nombre de mois estimé pour y parvenir.
- effortMensuel : épargne recommandée par mois.
- coussinSecuriteConseille : estimation de 3 mois de charges vitales pour être sereine en cas d'imprévu.
- challenge : 4 à 8 étapes ou paliers de progression (ex: Semaine 1, Semaine 2... ou Mois 1, Mois 2...), avec montantPeriode, totalCumule, et une petite victoire/encouragement enthousiaste à chaque palier.
- reglesAntiDepenses : 3 à 4 règles d'or psychologiques et pratiques pour protéger son épargne (ex: règle des 48h avant tout achat imprévu, bloquer l'argent hors du MoMo principal).`),
} as const;

export const moneyContext = (p: {
  raw: string; type: string; title: string; budget: number | null; currency: string;
}) => `
Ce que l'utilisatrice a décrit : "${p.raw}"
Type de parcours : ${p.type} (budget = budget perso, business = rentabilité business, savings = objectif épargne)
Titre : ${p.title}
Montant ou budget indiqué : ${p.budget ? `${p.budget} ${p.currency}` : "Non spécifié"}
`;
