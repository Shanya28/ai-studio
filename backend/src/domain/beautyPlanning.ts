import type { Project } from "../ai/orchestrator.js";

/**
 * "Every Day" et "This Week" ne sont JAMAIS générés par le modèle : ce sont des fonctions
 * pures qui réorganisent le contenu déjà généré par les modules Beauty (routine, hairCare,
 * lipsCare, oralCare, bodyCare, selfCare, looks) sur une grille temporelle. Le modèle a déjà
 * décidé QUOI faire (les étapes, les conseils) ; ici, le serveur décide seulement QUAND,
 * déterministiquement — cohérent avec CLAUDE.md, "le modèle décide, le serveur calcule".
 * Un module absent (non choisi dans le focus, ou échec de génération) donne simplement une
 * section vide, jamais une erreur : voir p.failed, jamais consulté ici volontairement, un
 * module manquant se traduit juste par l'absence de ses tâches dans le planning.
 */

export interface PlanTask {
  category: string;
  label: string;
  minutes: number;
}
export interface DayPlan {
  day: string;
  tasks: PlanTask[];
}

/** Durée estimée déterministe par catégorie et par étape : une moyenne raisonnable, jamais
    une précision médicale, jamais demandée au modèle (voir buildRoutineSchema/buildXSchema,
    aucun de ces schémas n'a de champ "durée"). */
const MINUTES_PER_STEP: Record<string, number> = {
  visage: 1.5, cheveux: 2, levres: 0.5, dents: 1, corps: 2, ongles: 3, "self-care": 5,
};
const round1 = (n: number) => Math.round(n * 10) / 10;

function stepTasks(category: string, steps: { step: string }[] | undefined): PlanTask[] {
  const perStep = MINUTES_PER_STEP[category] ?? 1;
  return (steps ?? []).map((s) => ({ category, label: s.step, minutes: round1(perStep) }));
}

/** Étapes quotidiennes de chaque module déjà généré, réunies par moment de la journée. */
export function buildEveryDay(p: Project): { matin: PlanTask[]; soir: PlanTask[] } {
  const m = p.modules;
  const matin: PlanTask[] = [
    ...stepTasks("visage", m.routine?.matin),
    ...stepTasks("cheveux", m.hairCare?.daily),
    ...stepTasks("levres", m.lipsCare?.daily),
    ...stepTasks("dents", m.oralCare?.matin),
    ...stepTasks("corps", m.bodyCare?.daily),
  ];
  const soir: PlanTask[] = [
    ...stepTasks("visage", m.routine?.soir),
    ...stepTasks("dents", m.oralCare?.soir),
  ];
  return { matin, soir };
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

/** Gestes hebdomadaires assignés à un jour fixe. Gabarit déterministe pour cette phase (pas
    une préférence utilisatrice, pas un choix du modèle) : cheveux → samedi (jour de lavage
    classique), ongles → mercredi, corps/lèvres/self-care → dimanche (jour de repos type). */
export function buildThisWeek(p: Project): DayPlan[] {
  const m = p.modules;
  const byDay = new Map<string, PlanTask[]>(DAYS.map((d) => [d, []]));
  const add = (day: string, tasks: PlanTask[]) => byDay.get(day)!.push(...tasks);

  add("Samedi", stepTasks("cheveux", m.hairCare?.weekly));
  add("Samedi", stepTasks("cheveux", m.hairCare?.washDay));
  add("Mercredi", stepTasks("ongles", (m.looks?.nails ?? []).map((n: any) => ({ step: n.name }))));
  add("Dimanche", stepTasks("corps", m.bodyCare?.weekly));
  add("Dimanche", stepTasks("levres", m.lipsCare?.weekly));
  add("Dimanche", stepTasks("self-care", (m.selfCare?.rituals ?? []).map((s: any) => ({ step: s.step }))));

  return DAYS.map((day) => ({ day, tasks: byDay.get(day)! }));
}
