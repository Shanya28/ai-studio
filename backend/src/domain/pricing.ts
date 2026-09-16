/** Table de prix unique. Le modèle ne choisit jamais un montant ni un nombre de crédits :
    ces valeurs sont figées ici, pas éparpillées dans le code ni renvoyées par l'IA. */

export type PlanCode = "free" | "creator";
export type BillingPeriod = "monthly" | "yearly";

export type PlanDef = {
  code: PlanCode;
  label: string;
  priceMonthlyFcfa: number;
  priceYearlyFcfa: number;
  monthlyCredits: number;
  features: string[];
};

export type CreditPackDef = { id: string; credits: number; priceFcfa: number; label: string };
export type AiActionCost = { action: string; credits: number };

export const PLANS: PlanDef[] = [
  {
    code: "free", label: "Free", priceMonthlyFcfa: 0, priceYearlyFcfa: 0, monthlyCredits: 20,
    features: ["Compte et accès aux studios", "Générations IA limitées", "Projets sauvegardés"],
  },
  {
    code: "creator", label: "Creator", priceMonthlyFcfa: 3900, priceYearlyFcfa: 39000, monthlyCredits: 300,
    features: ["Beaucoup plus de générations", "Modèles premium", "Export HD", "Sans filigrane", "Accès complet aux studios"],
  },
];

export const CREDIT_PACKS: CreditPackDef[] = [
  { id: "pack-100", credits: 100, priceFcfa: 1500, label: "100 crédits" },
  { id: "pack-300", credits: 300, priceFcfa: 3500, label: "300 crédits" },
  { id: "pack-1000", credits: 1000, priceFcfa: 8000, label: "1000 crédits" },
];

/** Coût en crédits par action IA. Une seule action est chiffrée pour l'instant (voir CLAUDE.md,
    chantier suivant) : les autres routes IA restent gratuites tant qu'elles n'y sont pas retenues. */
export const AI_ACTION_COSTS: AiActionCost[] = [
  { action: "module.regenerate", credits: 2 },
];

export const FREE_SIGNUP_CREDITS = 20;

export function planByCode(code: PlanCode): PlanDef {
  const p = PLANS.find((x) => x.code === code);
  if (!p) throw new Error(`Offre inconnue : ${code}`);
  return p;
}

export function packById(id: string): CreditPackDef {
  const p = CREDIT_PACKS.find((x) => x.id === id);
  if (!p) throw new Error(`Pack de crédits inconnu : ${id}`);
  return p;
}

export function creditCostOf(action: string): number {
  const a = AI_ACTION_COSTS.find((x) => x.action === action);
  if (!a) throw new Error(`Action inconnue dans la table de coûts : ${action}`);
  return a.credits;
}

/** Point d'accès unique pour le frontend (GET /billing/config) : jamais les constantes brutes
    directement, pour garder un seul endroit à faire évoluer vers une vraie table plus tard. */
export function getPricingConfig() {
  return { plans: PLANS, creditPacks: CREDIT_PACKS };
}
