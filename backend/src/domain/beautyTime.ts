/**
 * Le temps disponible est une contrainte réelle du moteur, pas une information affichée :
 * ces fonctions traduisent un temps déclaré en bornes d'étapes, injectées ensuite dans le
 * schéma Zod de la routine/du soin cheveux (voir ai/schemas.ts, buildRoutineSchema,
 * buildHairCareSchema). Le modèle ne convertit jamais lui-même une durée en nombre
 * d'étapes : c'est calculé ici, testé, et imposé comme plafond dur du schéma.
 */

export type HairType = "Raides" | "Ondulés" | "Bouclés" | "Crépus";
export const HAIR_TYPES: [HairType, ...HairType[]] = ["Raides", "Ondulés", "Bouclés", "Crépus"];

export type SkinTimeBudget = "5" | "10" | "15" | "30plus";
export type HairTimeBudget = "quotidien" | "15-30-semaine" | "30-60-semaine" | "1h-plus-semaine";

export interface StepBounds {
  min: number;
  max: number;
}

/** null = temps non déclaré : conserve le comportement historique (3 à 6 étapes), aucune
    contrainte nouvelle imposée. */
export function routineStepBounds(time: SkinTimeBudget | null): StepBounds {
  switch (time) {
    case "5": return { min: 2, max: 3 };
    case "10": return { min: 3, max: 4 };
    case "15": return { min: 3, max: 5 };
    case "30plus": return { min: 4, max: 6 };
    default: return { min: 3, max: 6 };
  }
}

export interface HairCareBounds {
  daily: StepBounds;
  weekly: StepBounds;
  washDay: StepBounds;
}

export function hairCareStepBounds(time: HairTimeBudget | null): HairCareBounds {
  switch (time) {
    case "quotidien": return { daily: { min: 2, max: 4 }, weekly: { min: 1, max: 2 }, washDay: { min: 3, max: 4 } };
    case "15-30-semaine": return { daily: { min: 1, max: 2 }, weekly: { min: 2, max: 3 }, washDay: { min: 3, max: 5 } };
    case "30-60-semaine": return { daily: { min: 1, max: 2 }, weekly: { min: 2, max: 4 }, washDay: { min: 4, max: 6 } };
    case "1h-plus-semaine": return { daily: { min: 1, max: 2 }, weekly: { min: 3, max: 5 }, washDay: { min: 5, max: 7 } };
    default: return { daily: { min: 1, max: 3 }, weekly: { min: 2, max: 4 }, washDay: { min: 3, max: 6 } };
  }
}
