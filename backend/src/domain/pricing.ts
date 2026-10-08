/** Table de prix unique. Le modèle ne choisit jamais un montant : ces valeurs sont figées ici,
    pas éparpillées dans le code ni renvoyées par l'IA.

    Modèle : on paie par projet, pas par « crédits ». Beauty et Tech sont gratuits et complets
    (porte d'entrée ; Tech le temps de le tester avec de vraies utilisatrices) ; le premier projet Event est gratuit et complet, avec la mention « Créé avec
    AI Studio for Girls » sur la page d'invitation ; à partir du deuxième Event, et pour tout
    projet Brand (dont seul l'aperçu positionnement + noms est gratuit), on débloque le projet
    à l'unité via MoMo, ou on prend l'offre Créatrice qui débloque tout, sans mention.
    Repères : une invitation imprimée coûte 200 à 500 FCFA pièce, une carte par une graphiste
    5 000 à 15 000, un logo 15 000 à 50 000 ; nos coûts (texte + photos) sont de quelques FCFA
    par projet. Le prix suit la valeur perçue et les montants qu'on envoie sans réfléchir sur
    MoMo, pas le coût. */

export type PlanCode = "free" | "creator";
export type BillingPeriod = "monthly" | "yearly";
export type StudioId = "event" | "brand" | "beauty" | "tech" | "money";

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
    features: ["Beauty Studio complet", "Tech Studio complet", "Money Studio complet", "Un projet Event complet, avec sa page d'invitation", "Brand Studio : positionnement et noms", "Projets sauvegardés"],
  },
  {
    code: "creator", label: "Créatrice", priceMonthlyFcfa: 4900, priceYearlyFcfa: 49000,
    features: ["Projets Event, cérémonies et Brand illimités", "Pages d'invitation sans mention", "Toutes les photos régénérables à volonté", "Accès complet à tous les studios"],
  },
];

/** Prix d'un projet à l'unité, par studio. Beauty, Tech et Money sont gratuits. */
export const PROJECT_PRICES: Record<StudioId, number | null> = { event: 1500, brand: 3000, beauty: null, tech: null, money: null };

/** Cérémonie d'Event Studio (mariage, dot, baptême, voir domain/ceremony.ts) : un seul prix,
    quelle que soit la cérémonie. Jamais comptée dans l'Event gratuit, et ne le consomme pas :
    le premier projet Event offert reste une fête ordinaire (voir billing/access.ts, rankOf).
    Repère : une invitation avec RSVP chez une freelance coûte 3 500 à 15 000 FCFA, sans les
    temps, le pagne, les cotisations ni les rôles. */
export const CEREMONY_PRICE = 3000;

/** Nombre de projets complets offerts sans payer, par studio, dans l'ordre de création.
    Brand : 0 projet complet, mais l'aperçu (positionnement, noms) reste visible sur tous. */
export const FREE_FULL_PROJECTS: Record<StudioId, number> = { event: 1, brand: 0, beauty: Infinity, tech: Infinity, money: Infinity };

/** Modules Brand visibles sans payer : de quoi juger si la direction plaît, pas de quoi lancer
    la marque (pas de produits chiffrés, de packaging, de contenu Instagram ni de photos). */
export const BRAND_PREVIEW_MODULES = ["brief", "strategy", "names"];

export function planByCode(code: PlanCode): PlanDef {
  const p = PLANS.find((x) => x.code === code);
  if (!p) throw new Error(`Offre inconnue : ${code}`);
  return p;
}

export function projectPrice(studio: StudioId, ceremony = false): number {
  if (studio === "event" && ceremony) return CEREMONY_PRICE;
  const price = PROJECT_PRICES[studio];
  if (price == null) throw new Error(`Le studio ${studio} n'a pas de projet payant`);
  return price;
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
    projectPrices: PROJECT_PRICES,
    ceremonyPrice: CEREMONY_PRICE,
    freeFullProjects: { event: FREE_FULL_PROJECTS.event, brand: FREE_FULL_PROJECTS.brand },
    launchFree: isLaunchFreeActive(now),
    launchFreeUntil: LAUNCH_FREE_UNTIL,
  };
}
