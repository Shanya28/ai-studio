/** Table de prix unique. Le modèle ne choisit jamais un montant : ces valeurs sont figées ici,
    pas éparpillées dans le code ni renvoyées par l'IA.

    Modèle : on paie par projet, pas par « crédits ». L'aperçu d'une marque (positionnement et
    noms) est gratuit ; le reste se débloque à l'unité via MoMo, ou avec l'offre Créatrice qui
    ouvre toutes les marques. Repères : un logo chez une graphiste coûte 15 000 à 50 000 FCFA ;
    nos coûts tournent autour de 0,20 $ de photos par projet, plus les textes. Le prix suit la
    valeur perçue et les montants qu'on envoie sans réfléchir sur MoMo, pas le coût. */

export type PlanCode = "free" | "creator";
export type BillingPeriod = "monthly" | "yearly";

export type PlanDef = {
  code: PlanCode;
  label: string;
  priceMonthlyFcfa: number;
  priceYearlyFcfa: number;
  features: string[];
};

export const PLANS: PlanDef[] = [
  {
    code: "free", label: "Gratuit", priceMonthlyFcfa: 0, priceYearlyFcfa: 0,
    features: ["Le positionnement de ta marque", "Trois noms et trois slogans", "Projets sauvegardés"],
  },
  {
    code: "creator", label: "Créatrice", priceMonthlyFcfa: 4900, priceYearlyFcfa: 49000,
    features: ["Toutes tes marques complètes", "Logo, couleurs, produits et prix, packaging, Instagram", "Ta boutique à partager sur WhatsApp", "Textes et photos à refaire quand tu veux"],
  },
];

/** Prix d'une marque à l'unité. */
export const PROJECT_PRICE_FCFA = 3000;

/** Modules visibles sans payer : de quoi juger si la direction plaît, pas de quoi lancer
    la marque (pas de produits chiffrés, de packaging, de contenu Instagram ni de photos). */
export const PREVIEW_MODULES = ["brief", "strategy", "names"];

export function planByCode(code: PlanCode): PlanDef {
  const p = PLANS.find((x) => x.code === code);
  if (!p) throw new Error(`Offre inconnue : ${code}`);
  return p;
}

/** Date d'activation des paiements réels MTN MoMo. D'ici là, accès 100% gratuit et illimité pour tester et promouvoir l'application. */
export const LAUNCH_FREE_UNTIL = "2027-01-01T00:00:00.000Z";

export const isLaunchFreeActive = (now: Date = new Date()): boolean => {
  if (process.env.NODE_ENV === "test" && process.env.LAUNCH_FREE !== "true") return false;
  return now.getTime() < new Date(LAUNCH_FREE_UNTIL).getTime();
};

/** Point d'accès unique pour le frontend (GET /billing/config) : jamais les constantes brutes
    directement, pour garder un seul endroit à faire évoluer vers une vraie table plus tard. */
export function getPricingConfig(now: Date = new Date()) {
  return {
    plans: PLANS,
    projectPriceFcfa: PROJECT_PRICE_FCFA,
    launchFree: isLaunchFreeActive(now),
    launchFreeUntil: LAUNCH_FREE_UNTIL,
  };
}
